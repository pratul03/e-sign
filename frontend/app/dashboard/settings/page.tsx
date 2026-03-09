'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Bell, Lock, X, Loader2, AlertCircle, CheckCircle2, User, Mail, Phone, Camera, Download } from 'lucide-react'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { compressImage, validateImageFile, CompressionResult } from '@/lib/utils/compress-image'

interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  profilePicture?: string
  phone?: string
  updatedAt: string
}

interface FormState {
  firstName: string
  lastName: string
  phone: string
  profilePicture: string
}

interface PasswordFormState {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export default function SettingsPage() {
  const { user, setProfile: updateAuthStore } = useAuthStore()
  const [profile, setLocalProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  // Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [formData, setFormData] = useState<FormState>({
    firstName: '',
    lastName: '',
    phone: '',
    profilePicture: '',
  })
  const [isSubmittingProfile, setIsSubmittingProfile] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [editSuccess, setEditSuccess] = useState<string | null>(null)
  const [isDragActive, setIsDragActive] = useState(false)
  const [compressionInfo, setCompressionInfo] = useState<CompressionResult | null>(null)
  const [isCompressing, setIsCompressing] = useState(false)
  
  // Password Modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [passwordForm, setPasswordForm] = useState<PasswordFormState>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)

  // Fetch user profile on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await api.get('/users/profile')
        const profileData = response.data as UserProfile
        setLocalProfile(profileData)
      } catch (err: any) {
        const errorMessage = err.response?.data?.message || 'Failed to load profile'
        setError(errorMessage)
        console.error('Profile fetch error:', err)
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchProfile()
    }
  }, [user])

  // Open edit modal and populate form
  const handleOpenEditModal = () => {
    if (profile) {
      setFormData({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone || '',
        profilePicture: profile.profilePicture || '',
      })
      setPreviewImage(profile.profilePicture || null)
      setEditError(null)
      setEditSuccess(null)
      setIsEditModalOpen(true)
    }
  }

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false)
    setFormData({
      firstName: '',
      lastName: '',
      phone: '',
      profilePicture: '',
    })
    setPreviewImage(null)
    setIsDragActive(false)
    setCompressionInfo(null)
  }

  const handleProfileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await processImageFile(file)
    }
  }

  const processImageFile = async (file: File) => {
    // Validate file type and size before compression
    const validationError = validateImageFile(file, 10)
    if (validationError) {
      setEditError(validationError)
      return
    }

    setIsCompressing(true)
    setEditError(null)

    try {
      console.log('🖼️ Starting image compression...')
      console.log(`📦 Original file size: ${(file.size / 1024 / 1024).toFixed(2)} MB (${file.size} bytes)`)
      console.log(`📄 File name: ${file.name}`)
      console.log(`🎨 File type: ${file.type}`)

      // Compress the image
      const result = await compressImage(file, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.8, // 80% quality for good compression
        format: 'image/webp', // WebP for best compression
      })

      // Set the compressed image as preview and form data
      setPreviewImage(result.base64)
      setFormData((prev) => ({
        ...prev,
        profilePicture: result.base64,
      }))
      setCompressionInfo(result)

      // Log compression results
      console.log('✅ Image compression complete!')
      console.log(`📊 Compression results:`)
      console.log(`   Original: ${result.originalSizeKB}`)
      console.log(`   Compressed: ${result.compressedSizeKB}`)
      console.log(`   Saved: ${result.compressionRatio}`)
      console.log(`   Space saved: ${((1 - result.compressedSize / result.originalSize) * 100).toFixed(1)}%`)
      console.log(`   Compressed base64 length: ${result.base64.length} characters`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to compress image'
      console.error('❌ Compression failed:', errorMsg)
      setEditError(errorMsg)
    } finally {
      setIsCompressing(false)
    }
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(true)
  }

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
  }

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
    
    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      await processImageFile(file)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingProfile(true)
    setEditError(null)
    setEditSuccess(null)

    try {
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        profilePicture: formData.profilePicture || undefined,
      }

      // Log payload info
      if (payload.profilePicture) {
        console.log('📤 Sending compressed image to backend...')
        console.log(`   Payload size: ${(new Blob([JSON.stringify(payload)]).size / 1024).toFixed(2)} KB`)
        console.log(`   Base64 image length: ${payload.profilePicture.length} characters`)
      }

      const response = await api.put('/users/profile', payload)
      const updatedProfile = response.data

      // Update local profile state
      setLocalProfile(updatedProfile)
      setEditSuccess('Profile updated successfully!')
      console.log('✅ Profile updated successfully on backend!')
      
      // Update auth store to sync navbar in real-time
      if (user) {
        updateAuthStore({
          ...user,
          firstName: updatedProfile.firstName,
          lastName: updatedProfile.lastName,
          profilePicture: updatedProfile.profilePicture,
          phone: updatedProfile.phone,
        })
        console.log('🔄 Auth store updated - navbar will sync automatically!')
      }
      
      setTimeout(() => {
        handleCloseEditModal()
      }, 1500)
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update profile'
      console.error('❌ Failed to update profile:', errorMessage)
      setEditError(errorMessage)
    } finally {
      setIsSubmittingProfile(false)
    }
  }

  // Password form handlers
  const handleOpenPasswordModal = () => {
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    })
    setPasswordError(null)
    setPasswordSuccess(null)
    setIsPasswordModalOpen(true)
  }

  const handleClosePasswordModal = () => {
    setIsPasswordModalOpen(false)
  }

  const handlePasswordInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmittingPassword(true)
    setPasswordError(null)
    setPasswordSuccess(null)

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match')
      setIsSubmittingPassword(false)
      return
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long')
      setIsSubmittingPassword(false)
      return
    }

    try {
      await api.put('/users/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      })

      setPasswordSuccess('Password changed successfully!')
      setTimeout(() => {
        handleClosePasswordModal()
      }, 1500)
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to change password'
      setPasswordError(errorMessage)
    } finally {
      setIsSubmittingPassword(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
      </div>

      {/* Alert Messages */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{success}</p>
        </div>
      )}

      {/* Account Settings - View Mode */}
      <Card className="p-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-bold text-foreground">Account Information</h3>
            </div>
            <Button onClick={handleOpenEditModal} className="gap-2">
              Edit Profile
            </Button>
          </div>

          {profile && (
            <div className="space-y-6">
              {/* Profile Picture Display */}
              <div className="flex items-center gap-6">
                <div className="shrink-0">
                  {profile.profilePicture ? (
                    <img
                      src={profile.profilePicture}
                      alt="Profile"
                      className="w-24 h-24 rounded-lg object-cover border-2 border-border shadow-sm"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground text-2xl font-bold shadow-sm">
                      {profile.firstName[0]}
                      {profile.lastName[0]}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {profile.email}
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {profile.phone || 'No phone number'}
                  </p>
                </div>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">First Name</p>
                  <p className="text-foreground font-medium">{profile.firstName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Last Name</p>
                  <p className="text-foreground font-medium">{profile.lastName}</p>
                </div>
              </div>

              <div className="text-xs text-muted-foreground pt-2 border-t border-border">
                Last updated: {new Date(profile.updatedAt).toLocaleDateString()}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Security Settings */}
      <Card className="p-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-bold text-foreground">Security</h3>
            </div>
            <Button onClick={handleOpenPasswordModal} variant="outline">
              Change Password
            </Button>
          </div>
          <p className="text-muted-foreground text-sm">Keep your account secure by regularly updating your password</p>
        </div>
      </Card>

      {/* Notification Settings */}
      <Card className="p-6">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-bold text-foreground">Notifications</h3>
          </div>
          <div className="space-y-4">
            {[
              'Document signed notifications',
              'Team activity updates',
              'Weekly digest',
            ].map((notification, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition">
                <input
                  type="checkbox"
                  id={`notify-${idx}`}
                  defaultChecked
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor={`notify-${idx}`} className="text-sm text-foreground cursor-pointer flex-1">
                  {notification}
                </label>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-3xl shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-lg">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Edit Profile</h2>
                  <p className="text-xs text-muted-foreground">Update your personal information</p>
                </div>
              </div>
              <Button
                onClick={handleCloseEditModal}
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Modal Content - 2 Column Layout */}
            <form onSubmit={handleSaveProfile}>
              <div className="p-6 flex gap-6">
                {/* Left Column - Profile Picture */}
                <div className="w-64 space-y-3 shrink-0">
                  <div className="text-sm font-medium text-foreground/80 mb-2">Profile Picture</div>
                  
                  <div
                    onDragOver={handleDragOver}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed rounded-xl p-4 transition-all ${
                      isDragActive 
                        ? 'border-primary bg-primary/5 scale-[1.02]' 
                        : 'border-border hover:border-primary/50 hover:bg-primary/5'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-3">
                      {/* Preview */}
                      <div className="relative">
                        {previewImage ? (
                          <div className="relative group">
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl z-10 flex items-center justify-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewImage(null)
                                  setFormData((prev) => ({
                                    ...prev,
                                    profilePicture: '',
                                  }))
                                }}
                                className="bg-white/20 backdrop-blur-sm text-white rounded-full p-1.5 hover:bg-white/30 transition"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            <img
                              src={previewImage}
                              alt="Profile preview"
                              className="w-36 h-36 rounded-xl object-cover border-2 border-border shadow-lg"
                            />
                          </div>
                        ) : (
                          <div className="w-36 h-36 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border-2 border-dashed border-primary/30 flex flex-col items-center justify-center gap-2">
                            <div className="p-3 bg-primary/10 rounded-full">
                              <Camera className="w-8 h-8 text-primary/60" />
                            </div>
                            <span className="text-xs text-muted-foreground font-medium">No image</span>
                          </div>
                        )}
                      </div>

                      {/* Upload Area */}
                      <div className="w-full text-center space-y-1.5">
                        <p className="text-xs text-muted-foreground">
                          {isDragActive ? (
                            <span className="text-primary font-medium">Drop to upload</span>
                          ) : (
                            'Drag & drop or click to browse'
                          )}
                        </p>
                        <p className="text-[10px] text-muted-foreground/70">
                          PNG, JPG up to 5MB
                        </p>
                      </div>

                      {/* File Input */}
                      <label className="w-full cursor-pointer">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={isCompressing}
                          className="hidden"
                        />
                        <span className={`inline-flex items-center justify-center w-full px-3 py-2 bg-primary/10 text-primary rounded-lg font-medium text-xs hover:bg-primary/20 transition border border-primary/20 ${isCompressing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                          {isCompressing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                              Compressing...
                            </>
                          ) : (
                            <>
                              <Camera className="w-3.5 h-3.5 mr-1.5" />
                              {previewImage ? 'Change Photo' : 'Upload Photo'}
                            </>
                          )}
                        </span>
                      </label>

                      {/* Compression Info */}
                      {compressionInfo && (
                        <div className="mt-3 p-2.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg space-y-2">
                          <div className="flex items-center gap-2">
                            <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <p className="text-[11px] font-medium text-blue-700 dark:text-blue-400">Compression Applied</p>
                          </div>
                          <div className="text-[10px] text-blue-600 dark:text-blue-300 space-y-1">
                            <div>Original: <span className="font-semibold">{compressionInfo.originalSizeKB}</span></div>
                            <div>Compressed: <span className="font-semibold">{compressionInfo.compressedSizeKB}</span></div>
                            <div>Saved: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{compressionInfo.compressionRatio}</span> of original</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column - Form Fields */}
                <div className="flex-1 space-y-4">
                  {/* Alerts */}
                  {editError && (
                    <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                      <p className="text-xs text-destructive font-medium">{editError}</p>
                    </div>
                  )}

                  {editSuccess && (
                    <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg dark:bg-emerald-900/20 dark:border-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{editSuccess}</p>
                    </div>
                  )}

                  {/* Personal Information */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-foreground mb-3">Personal Information</h3>
                      <div className="space-y-3">
                        {/* Name Fields */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-foreground/80">
                              First Name <span className="text-destructive">*</span>
                            </label>
                            <Input
                              type="text"
                              name="firstName"
                              value={formData.firstName}
                              onChange={handleProfileInputChange}
                              className="h-9 rounded-lg border-border focus:border-primary focus:ring-1 focus:ring-primary text-sm transition"
                              placeholder="John"
                              required
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-medium text-foreground/80">
                              Last Name <span className="text-destructive">*</span>
                            </label>
                            <Input
                              type="text"
                              name="lastName"
                              value={formData.lastName}
                              onChange={handleProfileInputChange}
                              className="h-9 rounded-lg border-border focus:border-primary focus:ring-1 focus:ring-primary text-sm transition"
                              placeholder="Doe"
                              required
                            />
                          </div>
                        </div>

                        {/* Phone */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-foreground/80">Phone Number</label>
                          <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <Input
                              type="tel"
                              name="phone"
                              value={formData.phone}
                              onChange={handleProfileInputChange}
                              placeholder="+1 (555) 123-4567"
                              className="h-9 pl-9 rounded-lg border-border focus:border-primary focus:ring-1 focus:ring-primary text-sm transition"
                            />
                          </div>
                          <p className="text-[10px] text-muted-foreground/70">Include country code for international numbers</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between px-6 py-4 bg-muted/30 border-t border-border rounded-b-xl">
                <div className="text-xs text-muted-foreground">
                  <span className="text-destructive">*</span> Required fields
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseEditModal}
                    disabled={isSubmittingProfile}
                    className="h-9 px-4 text-sm rounded-lg border-border hover:bg-muted transition"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmittingProfile}
                    className="h-9 px-4 text-sm rounded-lg bg-primary hover:bg-primary/90 transition min-w-[80px]"
                  >
                    {isSubmittingProfile ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Saving
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Change Password Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-md shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-lg">
                  <Lock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Change Password</h2>
                  <p className="text-xs text-muted-foreground">Update your password</p>
                </div>
              </div>
              <Button
                onClick={handleClosePasswordModal}
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Modal Content */}
            <form onSubmit={handleChangePassword} className="p-6 space-y-4">
              {passwordError && (
                <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                  <p className="text-xs text-destructive font-medium">{passwordError}</p>
                </div>
              )}

              {passwordSuccess && (
                <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg dark:bg-emerald-900/20 dark:border-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{passwordSuccess}</p>
                </div>
              )}

              {/* Current Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground/80">
                  Current Password <span className="text-destructive">*</span>
                </label>
                <Input
                  type="password"
                  name="currentPassword"
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordInputChange}
                  className="h-9 rounded-lg border-border focus:border-primary focus:ring-1 focus:ring-primary text-sm transition"
                  placeholder="Enter current password"
                  required
                />
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground/80">
                  New Password <span className="text-destructive">*</span>
                </label>
                <Input
                  type="password"
                  name="newPassword"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordInputChange}
                  placeholder="Min 8 characters"
                  className="h-9 rounded-lg border-border focus:border-primary focus:ring-1 focus:ring-primary text-sm transition"
                  required
                />
                <p className="text-[10px] text-muted-foreground/70">At least 8 characters</p>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground/80">
                  Confirm Password <span className="text-destructive">*</span>
                </label>
                <Input
                  type="password"
                  name="confirmPassword"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordInputChange}
                  className="h-9 rounded-lg border-border focus:border-primary focus:ring-1 focus:ring-primary text-sm transition"
                  placeholder="Re-enter new password"
                  required
                />
              </div>

              {/* Modal Actions */}
              <div className="flex gap-2 justify-end pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClosePasswordModal}
                  disabled={isSubmittingPassword}
                  className="h-9 px-4 text-sm rounded-lg border-border hover:bg-muted transition"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingPassword}
                  className="h-9 px-4 text-sm rounded-lg bg-primary hover:bg-primary/90 transition min-w-[80px]"
                >
                  {isSubmittingPassword ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Changing
                    </>
                  ) : (
                    'Change'
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
};