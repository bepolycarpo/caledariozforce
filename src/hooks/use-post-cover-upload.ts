import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { createLogger } from "@/lib/logger";

const log = createLogger("post-cover-upload");

/**
 * Hook do upload de capa do PostDialog (Onda 2.5).
 * Preserva bucket, path, tamanho máximo, comportamento signed/public e toasts.
 * O shell continua responsável por atualizar form.cover_url com a URL retornada.
 */

const MAX_MB = 200;
const BUCKET = "post-covers";

export interface UsePostCoverUploadResult {
  uploading: boolean;
  uploadCover: (file: File) => Promise<string | null>;
}

export function usePostCoverUpload(): UsePostCoverUploadResult {
  const [uploading, setUploading] = useState(false);

  const uploadCover = useCallback(async (file: File): Promise<string | null> => {
    if (!file) return null;
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Arquivo maior que ${MAX_MB}MB`);
      return null;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
        upsert: false,
        contentType: file.type,
      });
      if (error) throw error;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      // bucket is private; getPublicUrl may 401 — probe and fall back to signed.
      let url = data.publicUrl;
      const probe = await fetch(url, { method: "HEAD" }).catch(() => null);
      if (!probe || !probe.ok) {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
        if (signed?.signedUrl) url = signed.signedUrl;
      }
      toast.success("Imagem enviada");
      return url;
    } catch (e) {
      log.error("upload failed", e);
      toast.error("Falha ao enviar imagem");
      return null;
    } finally {
      setUploading(false);
    }
  }, []);

  return { uploading, uploadCover };
}
