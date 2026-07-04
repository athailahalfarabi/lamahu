// ═══════════════════════════════════════════════════════
// utils/firestoreQueries.ts — Firestore Helper Functions
// ═══════════════════════════════════════════════════════

import type { BeritaItem, GaleriItem, PaketUmroh, UserProfile } from "@/types";
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    orderBy,
    query,
    setDoc,
    updateDoc,
    where,
} from "firebase/firestore";
import { db } from "./firebase";

export interface AccountData {
  id: string;
  identity: string;
  password: string;
  type: "email" | "phone";
  userProfile: UserProfile | null;
}

export async function getAccountByIdentity(
  identity: string,
): Promise<AccountData | null> {
  try {
    const accountsRef = collection(db, "accounts");
    const q = query(accountsRef, where("identity", "==", identity));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const docSnap = snapshot.docs[0];
    return { ...docSnap.data(), id: docSnap.id } as AccountData;
  } catch (error) {
    console.error("❌ Error getting account by identity:", error);
    return null;
  }
}

export async function saveAccount(
  accountId: string,
  data: Omit<AccountData, "id">,
): Promise<boolean> {
  try {
    const accountRef = doc(db, "accounts", accountId);
    await setDoc(accountRef, data);
    console.log("✅ Account saved:", accountId);
    return true;
  } catch (error) {
    console.error("❌ Error saving account:", error);
    return false;
  }
}

export async function updateAccount(
  accountId: string,
  updates: Partial<Omit<AccountData, "id">>,
): Promise<boolean> {
  try {
    const accountRef = doc(db, "accounts", accountId);
    await updateDoc(accountRef, updates);
    console.log("✅ Account updated:", accountId);
    return true;
  } catch (error) {
    console.error("❌ Error updating account:", error);
    return false;
  }
}

// ── USERS ────────────────────────────────────────────────
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);
    return userDoc.exists() ? (userDoc.data() as UserProfile) : null;
  } catch (error) {
    console.error("❌ Error getting user profile:", error);
    return null;
  }
}

export async function saveUserProfile(
  userId: string,
  profile: UserProfile
): Promise<boolean> {
  try {
    const userRef = doc(db, "users", userId);
    await setDoc(userRef, profile);
    console.log("✅ User profile saved:", userId);
    return true;
  } catch (error) {
    console.error("❌ Error saving user profile:", error);
    return false;
  }
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<boolean> {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, updates);
    console.log("✅ User profile updated:", userId);
    return true;
  } catch (error) {
    console.error("❌ Error updating user profile:", error);
    return false;
  }
}

// ── PAKET (Packages) ─────────────────────────────────────
export type PaketData = PaketUmroh;

export async function fetchPaketData(): Promise<PaketData[]> {
  try {
    const paketRef = collection(db, "paket");
    const q = query(paketRef, orderBy("nama", "asc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as PaketData));
  } catch (error) {
    console.error("❌ Error fetching paket:", error);
    return [];
  }
}

export async function fetchPaketById(id: string): Promise<PaketData | null> {
  try {
    const paketRef = doc(db, "paket", id);
    const paketDoc = await getDoc(paketRef);
    return paketDoc.exists() ? ({ ...paketDoc.data(), id: paketDoc.id } as PaketData) : null;
  } catch (error) {
    console.error("❌ Error fetching paket by id:", error);
    return null;
  }
}

export async function addPaket(paketId: string, data: PaketData): Promise<boolean> {
  try {
    const paketRef = doc(db, "paket", paketId);
    await setDoc(paketRef, data);
    console.log("✅ Paket added:", paketId);
    return true;
  } catch (error) {
    console.error("❌ Error adding paket:", error);
    return false;
  }
}

export async function updatePaket(
  paketId: string,
  updates: Partial<PaketData>
): Promise<boolean> {
  try {
    const paketRef = doc(db, "paket", paketId);
    await updateDoc(paketRef, updates);
    console.log("✅ Paket updated:", paketId);
    return true;
  } catch (error) {
    console.error("❌ Error updating paket:", error);
    return false;
  }
}

export async function deletePaket(paketId: string): Promise<boolean> {
  try {
    const paketRef = doc(db, "paket", paketId);
    await deleteDoc(paketRef);
    console.log("✅ Paket deleted:", paketId);
    return true;
  } catch (error) {
    console.error("❌ Error deleting paket:", error);
    return false;
  }
}

// ── BERITA (News) ───────────────────────────────────────
export type BeritaData = BeritaItem;

export async function fetchBeritaData(): Promise<BeritaData[]> {
  try {
    const beritaRef = collection(db, "berita");
    const q = query(beritaRef, orderBy("tanggal", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ ...d.data(), id: d.id } as BeritaData))
      .filter((item) => item.isPublished);
  } catch (error) {
    console.error("❌ Error fetching berita:", error);
    return [];
  }
}

export async function fetchAllBeritaData(): Promise<BeritaData[]> {
  try {
    const beritaRef = collection(db, "berita");
    const q = query(beritaRef, orderBy("tanggal", "desc"));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as BeritaData));
  } catch (error) {
    console.error("❌ Error fetching all berita:", error);
    return [];
  }
}

export async function fetchBeritaById(id: string): Promise<BeritaData | null> {
  try {
    const beritaRef = doc(db, "berita", id);
    const beritaDoc = await getDoc(beritaRef);
    return beritaDoc.exists() ? ({ ...beritaDoc.data(), id: beritaDoc.id } as BeritaData) : null;
  } catch (error) {
    console.error("❌ Error fetching berita by id:", error);
    return null;
  }
}

export async function addBerita(beritaId: string, data: BeritaData): Promise<boolean> {
  try {
    const beritaRef = doc(db, "berita", beritaId);
    await setDoc(beritaRef, data);
    console.log("✅ Berita added:", beritaId);
    return true;
  } catch (error) {
    console.error("❌ Error adding berita:", error);
    return false;
  }
}

export async function updateBerita(
  beritaId: string,
  updates: Partial<BeritaData>
): Promise<boolean> {
  try {
    const beritaRef = doc(db, "berita", beritaId);
    await updateDoc(beritaRef, updates);
    console.log("✅ Berita updated:", beritaId);
    return true;
  } catch (error) {
    console.error("❌ Error updating berita:", error);
    return false;
  }
}

export async function deleteBerita(beritaId: string): Promise<boolean> {
  try {
    const beritaRef = doc(db, "berita", beritaId);
    await deleteDoc(beritaRef);
    console.log("✅ Berita deleted:", beritaId);
    return true;
  } catch (error) {
    console.error("❌ Error deleting berita:", error);
    return false;
  }
}

// ── GALERI (Gallery) ────────────────────────────────────
export type GaleriData = GaleriItem;

export async function fetchGaleriData(): Promise<GaleriData[]> {
  try {
    const galeriRef = collection(db, "galeri");
    const snapshot = await getDocs(galeriRef);
    const items = snapshot.docs.map((d) => {
      const raw = d.data() as Record<string, any>;
      const kategori = String(raw.kategori ?? "").toLowerCase().trim();
      const tanggalRaw = raw.tanggal;
      const tanggal =
        tanggalRaw && typeof (tanggalRaw as any).toDate === "function"
          ? (tanggalRaw as any).toDate().toISOString().split("T")[0]
          : String(tanggalRaw ?? "");
      return {
        ...raw,
        id: d.id,
        kategori,
        tanggal,
      } as GaleriData;
    });
    return items.sort((a, b) => {
      const dateA = new Date(a.tanggal).getTime() || 0;
      const dateB = new Date(b.tanggal).getTime() || 0;
      return dateB - dateA;
    });
  } catch (error) {
    console.error("❌ Error fetching galeri:", error);
    return [];
  }
}

export async function addGaleri(galeriId: string, data: GaleriData): Promise<boolean> {
  try {
    const galeriRef = doc(db, "galeri", galeriId);
    await setDoc(galeriRef, data);
    console.log("✅ Galeri added:", galeriId);
    return true;
  } catch (error) {
    console.error("❌ Error adding galeri:", error);
    return false;
  }
}

export async function updateGaleri(
  galeriId: string,
  updates: Partial<GaleriData>
): Promise<boolean> {
  try {
    const galeriRef = doc(db, "galeri", galeriId);
    await updateDoc(galeriRef, updates);
    console.log("✅ Galeri updated:", galeriId);
    return true;
  } catch (error) {
    console.error("❌ Error updating galeri:", error);
    return false;
  }
}

export async function deleteGaleri(galeriId: string): Promise<boolean> {
  try {
    const galeriRef = doc(db, "galeri", galeriId);
    await deleteDoc(galeriRef);
    console.log("✅ Galeri deleted:", galeriId);
    return true;
  } catch (error) {
    console.error("❌ Error deleting galeri:", error);
    return false;
  }
}
