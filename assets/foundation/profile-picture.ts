import type { SupabaseClient } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "./supabase";
import { useTexts } from "./texts";

/** The side of the picture in pixels. It is shown at most 48 points wide, so this is enough on every screen. */
const SIZE = 256;
/** The longest the picture may be in base64. The database has the same limit (profile_pictures.sql). */
const MAX = 100_000;
/** Every JPEG starts like this in base64. */
const JPEG = "data:image/jpeg;base64,/9j/";

/** The table is not in the app's generated types until they are generated again. */
const pictures = () => (supabase as unknown as SupabaseClient).from("profile_pictures");

/** The largest square in the middle of the picture. */
export function middleSquare(width: number, height: number) {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

/**
 * Makes a chosen file into a small square JPEG in base64. The original never leaves the phone, and because the picture
 * is drawn again, neither the place nor the time it was taken follows along.
 */
export async function pictureFromFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    const { x, y, side } = middleSquare(image.naturalWidth, image.naturalHeight);
    // JPEG has no transparency: without a white ground it turns black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, SIZE, SIZE);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, x, y, side, side, 0, 0, SIZE, SIZE);
    const data = canvas.toDataURL("image/jpeg", 0.85);
    const jpeg = data.slice(data.indexOf(",") + 1);
    if (!data.startsWith(JPEG) || jpeg.length > MAX) throw new Error("not a usable JPEG");
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The account's own picture. Null without one, or when it cannot be fetched: then the initials are shown. */
export function useProfilePicture(userId: string) {
  const t = useTexts();
  const client = useQueryClient();
  const queryKey = ["profile-picture", userId];
  const { data } = useQuery({
    queryKey,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<string | null> => {
      const { data: row, error } = await pictures()
        .select("jpeg")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (row?.jpeg as string | undefined) ?? null;
    },
  });
  /** `null` removes the picture. */
  const change = useMutation({
    // Without a network it must say so at once, not wait and send the picture later.
    networkMode: "always",
    mutationFn: async (file: File | null) => {
      const jpeg =
        file &&
        (await pictureFromFile(file).catch(() => {
          throw new Error(t.pictureUnusable);
        }));
      const { error } = await (jpeg
        ? pictures().upsert({ user_id: userId, jpeg })
        : pictures().delete().eq("user_id", userId));
      if (error) throw new Error(t.pictureNotSaved);
      return jpeg;
    },
    onSuccess: async (jpeg) => {
      // A fetch on its way must not put the old picture back.
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, jpeg);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return { picture: data ?? null, change: change.mutate, changing: change.isPending };
}
