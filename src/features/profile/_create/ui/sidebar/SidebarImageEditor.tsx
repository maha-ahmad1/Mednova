"use client"

import type React from "react"
import { useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Loader2, Upload, User, Pencil } from "lucide-react"
import { toast } from "sonner"
import { useUpdateProfileImage , type UserType } from "@/features/profile/_views/hooks/useUpdateProfileImage"
import Image from "next/image"
import { useSession } from "next-auth/react"
import { useProfileImageStore } from "@/store/useProfileImageStore"
import { useLocale, useTranslations } from "next-intl"
import { logger } from "@/utils/logger";
import { describeError } from "@/utils/logUtils";

interface SidebarImageEditorProps {
  currentImage: string
  userType: UserType
  userId?: string
  refetch?: () => void
}

export const SidebarImageEditor: React.FC<SidebarImageEditorProps> = ({ 
  currentImage, 
  userType, 
  userId, 
  refetch 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const locale = useLocale();
  const dir: "rtl" | "ltr" = locale === "ar" ? "rtl" : "ltr";
  const t = useTranslations("profileImageEditor")
  
  const { setImage: setStoreImage } = useProfileImageStore()
  
  const { data: session, update } = useSession()

  const { updateImage, isUpdating } = useUpdateProfileImage({
    userType,
    userId,
    onSuccess: async (data) => {
      const newImageUrl = data?.image || data?.data?.image || data?.data?.user?.image
      
      if (newImageUrl) {
        setStoreImage(newImageUrl)
        
        try {
          await update({
            user: {
              ...session?.user,
              image: newImageUrl
            }
          })
        } catch (error) {
          logger.error("Session update after image change failed", describeError(error));
        }
      }
      
      setIsModalOpen(false)
      setPreviewImage(null)
      setSelectedFile(null)
      toast.success(t("success"))
      
      if (refetch) {
        refetch()
      }
    },
    onError: () => {
      toast.error(t("error"))
    },
    refetch,
  })

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error(t("invalidType"))
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("tooLarge"))
      return
    }

    setSelectedFile(file)

    // Create preview URL
    const reader = new FileReader()
    reader.onloadend = () => {
      setPreviewImage(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    if (!selectedFile) {
      toast.error(t("selectImage"))
      return
    }

    await updateImage({
      image: selectedFile,
      customer_id: userId,
    })
  }

  const handleCancel = () => {
    setIsModalOpen(false)
    setPreviewImage(null)
    setSelectedFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const modalPreviewImage = previewImage || currentImage

  return (
    <>
      <div className="relative group w-20 h-20 shrink-0">
        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200">
          {currentImage && currentImage !== "/images/placeholder.svg" ? (
            <Image  
              src={currentImage || "/images/placeholder.svg"} 
              alt={t("profileAlt")} 
              width={100} 
              height={100} 
              className="object-cover w-full h-full" 
            />
          ) : (
            <div className="flex items-center justify-center w-full h-full bg-gray-100 text-gray-400">
              <User className="w-8 h-8" />
            </div>
          )}
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          type="button"
          aria-label={t("changeImage")}
          className="absolute bottom-0 end-0 bg-[#32A88D] text-white rounded-full p-2 hover:bg-[#2b8e77] transition-all shadow-md group-hover:scale-110"
          title={t("changeImage")}
        >
          <Pencil className="w-3 h-3" />
        </button>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-center">{t("title")}</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col items-center gap-4 py-4">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-[#32A88D]/20">
              {modalPreviewImage && modalPreviewImage !== "/images/placeholder.svg" ? (
                <Image
                  src={modalPreviewImage || "/images/placeholder.svg"}
                  alt={t("previewAlt")}
                  className="object-cover w-full h-full"
                  width={100}
                  height={100}
                />
              ) : (
                <div className="flex items-center justify-center w-full h-full bg-gray-100 text-gray-400">
                  <User className="w-12 h-12" />
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              id="image-upload"
            />

            <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full">
              <Upload className="w-4 h-4 me-2" />
              {t("choose")}
            </Button>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isUpdating}>
              {t("cancel")}
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={!selectedFile || isUpdating}
              className="bg-[#32A88D] hover:bg-[#2b8e77]"
            >
              {isUpdating && <Loader2 className="w-4 h-4 me-2 animate-spin" />}
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}