import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@modules/prisma';
import { StorageService } from '@modules/storage';
import * as bcrypt from 'bcrypt';
import { UpdateUserProfileDto, ChangePasswordDto } from './dto';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        profilePicture: true,
        phone: true,
        isSuperAdmin: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getUserOrganizations(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId, isActive: true },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
          },
        },
      },
    });

    return memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      logo: m.organization.logo,
      role: m.role,
    }));
  }

  async updateUserProfile(userId: string, updateUserProfileDto: UpdateUserProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Build update object with only provided fields
    const updateData: any = {};
    if (updateUserProfileDto.firstName !== undefined) {
      updateData.firstName = updateUserProfileDto.firstName;
    }
    if (updateUserProfileDto.lastName !== undefined) {
      updateData.lastName = updateUserProfileDto.lastName;
    }
    if (updateUserProfileDto.phone !== undefined) {
      updateData.phone = updateUserProfileDto.phone;
    }
    if (updateUserProfileDto.profilePicture !== undefined) {
      // Convert base64 to buffer and upload to Cloudinary
      const base64String = updateUserProfileDto.profilePicture;
      
      try {
        // Extract the base64 data (remove data:image/webp;base64, prefix)
        const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        
        // Upload to Cloudinary and get the full public URL
        const cloudinaryUrl = await this.storageService.upload(
          buffer,
          `user-profiles/${userId}/profile-picture`,
          { resource_type: 'image' }
        );
        
        console.log(`✅ Profile picture uploaded to Cloudinary: ${cloudinaryUrl}`);
        updateData.profilePicture = cloudinaryUrl;
      } catch (error) {
        console.error('❌ Error uploading profile picture to Cloudinary:', error);
        throw new BadRequestException('Failed to upload profile picture');
      }
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        profilePicture: true,
        phone: true,
        isSuperAdmin: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    const { currentPassword, newPassword, confirmPassword } = changePasswordDto;

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      throw new BadRequestException('New passwords do not match');
    }

    // Fetch user with password
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user has a password (OAuth users might not)
    if (!user.password) {
      throw new BadRequestException('User account does not have a password. Please use OAuth for authentication.');
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }
}
