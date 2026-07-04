// ═══════════════════════════════════════════════════════
// utils/firebaseStorage.ts — Firebase Storage Helpers
// ═══════════════════════════════════════════════════════

import {
    deleteObject,
    getDownloadURL,
    listAll,
    ref,
    uploadBytes
} from "firebase/storage";
import { auth, storage, storageBucket } from "./firebase";

async function uriToBlob(uri: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const xhr = new XMLHttpRequest();
      xhr.onerror = () => reject(new Error("Network request failed"));
      xhr.onload = () => {
        const { response } = xhr;
        if (response) resolve(response as Blob);
        else reject(new Error("Empty response while converting URI to Blob"));
      };
      xhr.responseType = "blob";
      xhr.open("GET", uri, true);
      xhr.send(null);
    } catch (err) {
      fetch(uri)
        .then((r) => r.blob())
        .then((b) => resolve(b))
        .catch((e) => reject(e));
    }
  });
}

/**
 * Upload File ke Firebase Storage
 * Path contoh: "galeri/image_1234567890.jpg"
 */
export async function uploadFile(
  uri: string,
  path: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  const fileRef = ref(storage, path);

  // Helper: guess content type from path
  const guessContentType = (p: string, fallback = "image/jpeg") => {
    const ext = p.split(".").pop()?.toLowerCase();
    if (!ext) return fallback;
    if (ext === "png") return "image/png";
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
    if (ext === "webp") return "image/webp";
    if (ext === "gif") return "image/gif";
    return fallback;
  };

  try {
    // Strategy 1: Blob (XMLHttpRequest) — preferred
    try {
      const blob = await uriToBlob(uri);
      const contentType = (blob as any)?.type || guessContentType(path);
      await uploadBytes(fileRef, blob as any, { contentType } as any);
      const downloadUrl = await getDownloadURL(fileRef);
      console.log("✅ File uploaded (blob):", path);
      return { success: true, url: downloadUrl };
    } catch (errBlob) {
      console.warn("uploadFile: blob upload failed, trying arrayBuffer fallback", errBlob);
    }

    // Strategy 2: fetch -> arrayBuffer -> Uint8Array
    try {
      const resp = await fetch(uri);
      const arrayBuffer = await resp.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);
      const contentType = resp.headers?.get?.("content-type") || guessContentType(path);
      await uploadBytes(fileRef, uint8, { contentType } as any);
      const downloadUrl = await getDownloadURL(fileRef);
      console.log("✅ File uploaded (arrayBuffer):", path);
      return { success: true, url: downloadUrl };
    } catch (errAB) {
      console.warn("uploadFile: arrayBuffer upload failed, will return error", errAB);
      throw errAB;
    }
  } catch (error) {
    const err = error as any;
    const errorMessage = err?.message || JSON.stringify(err);
    console.error("❌ Upload error (full):", err);
    return { success: false, error: errorMessage };
  }
}

/**
 * Upload Image untuk Galeri
 */
async function base64ToArrayBuffer(base64: string): Promise<ArrayBuffer> {
  const response = await fetch(`data:application/octet-stream;base64,${base64}`);
  return await response.arrayBuffer();
}

async function uploadToStorageRest(
  data: ArrayBuffer,
  path: string,
  contentType: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  if (!storageBucket) {
    return { success: false, error: "Storage bucket is not configured." };
  }

  const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o?uploadType=media&name=${encodeURIComponent(
    path
  )}`;
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;

  const headers: Record<string, string> = {
    "Content-Type": contentType,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(uploadUrl, {
    method: "POST",
    headers,
    body: data,
  });

  if (!response.ok) {
    const text = await response.text();
    return {
      success: false,
      error: `REST upload failed ${response.status}: ${text}`,
    };
  }

  const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o/${encodeURIComponent(
    path
  )}?alt=media`;
  return { success: true, url: downloadUrl };
}

export async function uploadBase64File(
  base64: string,
  path: string,
  contentType = "image/jpeg"
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const data = await base64ToArrayBuffer(base64);
    return await uploadToStorageRest(data, path, contentType);
  } catch (error) {
    const err = error as any;
    const errorMessage = err?.message || JSON.stringify(err);
    console.error("❌ Base64 upload error (full):", err);
    return { success: false, error: errorMessage };
  }
}

export async function uploadGaleriImage(
  uri: string,
  imageName: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  const timestamp = Date.now();
  const path = `galeri/${timestamp}_${imageName}`;
  return uploadFile(uri, path);
}

/**
 * Upload Image untuk Paket
 */
export async function uploadPaketImage(
  uri: string,
  paketId: string,
  imageName: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  const path = `paket/${paketId}/${imageName}`;
  return uploadFile(uri, path);
}

/**
 * Delete File dari Storage
 */
export async function deleteFile(path: string): Promise<boolean> {
  try {
    const fileRef = ref(storage, path);
    await deleteObject(fileRef);
    console.log("✅ File deleted:", path);
    return true;
  } catch (error) {
    console.error("❌ Delete error:", error);
    return false;
  }
}

/**
 * List Files di Folder tertentu
 */
export async function listFiles(
  folderPath: string
): Promise<{ success: boolean; files?: string[]; error?: string }> {
  try {
    const folderRef = ref(storage, folderPath);
    const result = await listAll(folderRef);
    
    const fileUrls = await Promise.all(
      result.items.map((item) => getDownloadURL(item))
    );
    
    console.log("✅ Files listed:", fileUrls.length);
    return { success: true, files: fileUrls };
  } catch (error) {
    const errorMessage = (error as Error).message;
    console.error("❌ List error:", errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Get Download URL dari path tertentu
 */
export async function getFileUrl(
  path: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const fileRef = ref(storage, path);
    const url = await getDownloadURL(fileRef);
    console.log("✅ File URL retrieved:", path);
    return { success: true, url };
  } catch (error) {
    const errorMessage = (error as Error).message;
    console.error("❌ Get URL error:", errorMessage);
    return { success: false, error: errorMessage };
  }
}
