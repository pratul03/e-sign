'use client'

import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Eye, Edit2, Trash2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export interface Column<T> {
  key: keyof T | 'actions'
  label: string
  render?: (value: any, row: T) => React.ReactNode
  width?: string
  sortable?: boolean
  className?: string
  headerClassName?: string
  align?: 'left' | 'center' | 'right'
  truncate?: boolean
}

export interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  onView?: (row: T) => void
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void
  loading?: boolean
  deletingId?: string | null
  idField?: keyof T
  emptyMessage?: string
  pageSize?: number
  showPagination?: boolean
  tableClassName?: string
  rowClassName?: string
  headerClassName?: string
  rowHoverClassName?: string
  cellPaddingClassName?: string
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  onView,
  onEdit,
  onDelete,
  loading = false,
  deletingId = null,
  idField = 'id' as keyof T,
  emptyMessage = 'No data available',
  pageSize: initialPageSize = 10,
  showPagination = true,
  tableClassName = '',
  rowClassName = '',
  headerClassName = 'bg-muted/50',
  rowHoverClassName = 'hover:bg-muted/50',
  cellPaddingClassName = 'py-3',
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)

  const actionColumn = columns.find((col) => col.key === 'actions')
  const dataColumns = columns.filter((col) => col.key !== 'actions')

  // Calculate pagination
  const totalItems = data.length
  const totalPages = Math.ceil(totalItems / pageSize)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedData = data.slice(startIndex, endIndex)

  const handlePageSizeChange = (newSize: string) => {
    const size = parseInt(newSize)
    setPageSize(size)
    setCurrentPage(1) // Reset to first page when page size changes
  }

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1))
  }

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 border rounded-lg">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Loading data...</p>
        </div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 border rounded-lg">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className={`border rounded-lg overflow-hidden ${tableClassName}`}>
        <Table>
          <TableHeader>
            <TableRow className={`${headerClassName} transition-colors`}>
              {dataColumns.map((column) => (
                <TableHead
                  key={String(column.key)}
                  className={`${column.width ? `w-${column.width}` : ''} ${
                    column.align ? `text-${column.align}` : 'text-left'
                  } ${column.headerClassName || ''}`}
                >
                  {column.label}
                </TableHead>
              ))}
              {actionColumn && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedData.map((row, idx) => (
              <TableRow
                key={String(row[idField]) || idx}
                className={`${rowHoverClassName} transition-colors ${rowClassName}`}
              >
                {dataColumns.map((column) => (
                  <TableCell
                    key={String(column.key)}
                    className={`${cellPaddingClassName} ${
                      column.align ? `text-${column.align}` : 'text-left'
                    } ${column.truncate ? 'truncate' : ''} ${column.className || ''}`}
                  >
                    {column.render ? (
                      column.render(row[column.key], row)
                    ) : (
                      <span className="text-sm">{String(row[column.key] || '-')}</span>
                    )}
                  </TableCell>
                ))}
                {actionColumn && (
                  <TableCell className={`text-right ${cellPaddingClassName}`}>
                    <div className="flex gap-2 justify-end">
                      {onView && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onView(row)}
                          title="View"
                          className="p-0 w-8 h-8"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      )}
                      {onEdit && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(row)}
                          title="Edit"
                          className="p-0 w-8 h-8"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onDelete(row)}
                          disabled={deletingId === String(row[idField])}
                          title="Delete"
                          className="p-0 w-8 h-8 text-destructive hover:text-destructive"
                        >
                          {deletingId === String(row[idField]) ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {showPagination && totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Rows per page:</span>
            <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of {totalItems}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviousPage}
              disabled={currentPage === 1}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-1 min-w-[80px] justify-center">
              <input
                type="number"
                min="1"
                max={totalPages}
                value={currentPage}
                onChange={(e) => {
                  const page = parseInt(e.target.value) || 1
                  setCurrentPage(Math.min(Math.max(page, 1), totalPages))
                }}
                className="w-10 h-8 px-2 py-1 border rounded text-center text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-sm text-muted-foreground">/ {totalPages}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
