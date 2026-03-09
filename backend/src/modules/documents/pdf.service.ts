import { Injectable } from '@nestjs/common';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

@Injectable()
export class PdfService {
  /**
   * Generate a PDF from HTML template content.
   * Converts the template's rich text into a styled PDF document.
   */
  async generatePdfFromTemplate(
    templateName: string,
    htmlContent: string,
  ): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Parse HTML content into structured blocks
    const blocks = this.parseHtmlToBlocks(htmlContent);

    let page = pdfDoc.addPage([612, 792]); // Letter size
    const margin = 50;
    const pageWidth = 612 - margin * 2;
    let yPos = 792 - margin;

    // Draw document title
    const titleSize = 20;
    page.drawText(templateName, {
      x: margin,
      y: yPos,
      size: titleSize,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.1),
    });
    yPos -= titleSize + 12;

    // Draw a separator line
    page.drawLine({
      start: { x: margin, y: yPos },
      end: { x: 612 - margin, y: yPos },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8),
    });
    yPos -= 20;

    // Render each block
    for (const block of blocks) {
      // Check if we need a new page
      if (yPos < margin + 40) {
        page = pdfDoc.addPage([612, 792]);
        yPos = 792 - margin;
      }

      const fontSize = block.type === 'h1' ? 18 :
                       block.type === 'h2' ? 16 :
                       block.type === 'h3' ? 14 : 11;

      const currentFont = ['h1', 'h2', 'h3', 'bold'].includes(block.type) ? boldFont : font;
      const lineHeight = fontSize + 6;

      if (block.type === 'image' && block.src) {
        try {
          const imgBytes = this.decodeBase64Image(block.src);
          if (imgBytes) {
            let img;
            if (block.src.includes('image/png')) {
              img = await pdfDoc.embedPng(imgBytes);
            } else {
              img = await pdfDoc.embedJpg(imgBytes);
            }

            const maxWidth = Math.min(pageWidth, block.width || 300);
            const scale = maxWidth / img.width;
            const imgHeight = img.height * scale;

            if (yPos - imgHeight < margin) {
              page = pdfDoc.addPage([612, 792]);
              yPos = 792 - margin;
            }

            page.drawImage(img, {
              x: margin,
              y: yPos - imgHeight,
              width: maxWidth,
              height: imgHeight,
            });
            yPos -= imgHeight + 10;
          }
        } catch {
          // Skip images that can't be embedded
        }
        continue;
      }

      if (block.type === 'hr') {
        page.drawLine({
          start: { x: margin, y: yPos },
          end: { x: 612 - margin, y: yPos },
          thickness: 0.5,
          color: rgb(0.7, 0.7, 0.7),
        });
        yPos -= 15;
        continue;
      }

      if (block.type === 'spacer') {
        yPos -= 10;
        continue;
      }

      // Word-wrap and draw text
      const lines = this.wrapText(block.text, currentFont, fontSize, pageWidth);
      for (const line of lines) {
        if (yPos < margin + 20) {
          page = pdfDoc.addPage([612, 792]);
          yPos = 792 - margin;
        }

        page.drawText(line, {
          x: block.type === 'li' ? margin + 15 : margin,
          y: yPos,
          size: fontSize,
          font: currentFont,
          color: rgb(0.15, 0.15, 0.15),
        });
        yPos -= lineHeight;
      }

      // Add spacing after headings
      if (['h1', 'h2', 'h3'].includes(block.type)) {
        yPos -= 4;
      }
    }

    // Add footer with page numbers
    const pages = pdfDoc.getPages();
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const footerText = `Page ${i + 1} of ${pages.length}`;
      const textWidth = font.widthOfTextAtSize(footerText, 9);
      p.drawText(footerText, {
        x: (612 - textWidth) / 2,
        y: 25,
        size: 9,
        font,
        color: rgb(0.5, 0.5, 0.5),
      });
    }

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  /**
   * Embed a signature image into an existing PDF at specified coordinates.
   * Returns the new PDF with the signature applied.
   */
  async applySignatureToPdf(
    pdfBuffer: Buffer,
    signatureBase64: string,
    pageNumber: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): Promise<Buffer> {
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const pages = pdfDoc.getPages();

    const pageIndex = Math.min(pageNumber - 1, pages.length - 1);
    const page = pages[Math.max(0, pageIndex)];

    // Decode signature image
    const sigBytes = this.decodeBase64Image(signatureBase64);
    if (!sigBytes) {
      throw new Error('Invalid signature image data');
    }

    let sigImage;
    if (signatureBase64.includes('image/png')) {
      sigImage = await pdfDoc.embedPng(sigBytes);
    } else {
      sigImage = await pdfDoc.embedJpg(sigBytes);
    }

    // Draw signature on the page
    page.drawImage(sigImage, {
      x,
      y: page.getHeight() - y - height, // PDF coordinate system is bottom-up
      width,
      height,
    });

    // Add signing timestamp below signature
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    page.drawText(`Digitally signed: ${timestamp}`, {
      x,
      y: page.getHeight() - y - height - 12,
      size: 7,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }

  /**
   * Parse HTML content from TipTap editor into renderable blocks.
   */
  private parseHtmlToBlocks(html: string): Array<{
    type: string;
    text: string;
    src?: string;
    width?: number;
  }> {
    const blocks: Array<{ type: string; text: string; src?: string; width?: number }> = [];

    if (!html) {
      blocks.push({ type: 'p', text: '(No content)' });
      return blocks;
    }

    // Remove script/style tags for safety
    const sanitized = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '');

    // Split into tag segments
    const tagRegex = /<(\/?)(\w+)[^>]*>|([^<]+)/g;
    let match: RegExpExecArray | null;
    let currentType = 'p';
    let currentText = '';

    while ((match = tagRegex.exec(sanitized)) !== null) {
      const [, isClosing, tagName, textContent] = match;

      if (textContent) {
        // It's text content
        const decoded = this.decodeHtmlEntities(textContent.trim());
        if (decoded) {
          currentText += decoded + ' ';
        }
        continue;
      }

      const tag = (tagName || '').toLowerCase();

      if (isClosing) {
        // Closing tag - flush current text
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
        if (['h1', 'h2', 'h3', 'p', 'li', 'blockquote'].includes(tag)) {
          currentType = 'p'; // Reset to default
        }
        continue;
      }

      // Opening tag
      if (['h1', 'h2', 'h3'].includes(tag)) {
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
        currentType = tag;
      } else if (tag === 'p' || tag === 'div') {
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
        currentType = 'p';
      } else if (tag === 'li') {
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
        currentType = 'li';
        currentText = '• ';
      } else if (tag === 'strong' || tag === 'b') {
        // Handle inline bold
      } else if (tag === 'br') {
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
      } else if (tag === 'hr') {
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
        blocks.push({ type: 'hr', text: '' });
      } else if (tag === 'img') {
        if (currentText.trim()) {
          blocks.push({ type: currentType, text: currentText.trim() });
          currentText = '';
        }
        // Extract src and width from the img tag
        const srcMatch = match[0].match(/src="([^"]+)"/);
        const widthMatch = match[0].match(/width="(\d+)"/);
        if (srcMatch) {
          blocks.push({
            type: 'image',
            text: '',
            src: srcMatch[1],
            width: widthMatch ? parseInt(widthMatch[1]) : undefined,
          });
        }
      }
    }

    // Flush remaining text
    if (currentText.trim()) {
      blocks.push({ type: currentType, text: currentText.trim() });
    }

    if (blocks.length === 0) {
      blocks.push({ type: 'p', text: '(No content)' });
    }

    return blocks;
  }

  /**
   * Word wrap text to fit within a given width.
   */
  private wrapText(
    text: string,
    font: any,
    fontSize: number,
    maxWidth: number,
  ): string[] {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const width = font.widthOfTextAtSize(testLine, fontSize);

      if (width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines.length > 0 ? lines : [''];
  }

  /**
   * Decode a base64 data URI image into raw bytes.
   */
  private decodeBase64Image(dataUri: string): Uint8Array | null {
    try {
      const base64Match = dataUri.match(/^data:image\/\w+;base64,(.+)$/);
      if (!base64Match) return null;
      const base64Data = base64Match[1];
      return Uint8Array.from(Buffer.from(base64Data, 'base64'));
    } catch {
      return null;
    }
  }

  /**
   * Decode common HTML entities.
   */
  private decodeHtmlEntities(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }
}
