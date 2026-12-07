/**
 * lib/userAddress.ts
 * Menyimpan & membaca alamat pengiriman user dari localStorage.
 * Digunakan di keranjang, ShopTheLook, dan dikirim ke API lacak kurir.
 */

export interface UserAddress {
  name: string;       // nama penerima
  phone: string;      // nomor WhatsApp
  address: string;    // alamat lengkap
  email?: string;     // email pembeli (optional)
  savedAt?: string;
}

const STORAGE_KEY = "nayla_user_address";
export const ADDRESS_UPDATED_EVENT = "nayla_address_updated";

export function getSavedAddress(): UserAddress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserAddress;
  } catch {
    return null;
  }
}

export function saveAddress(addr: UserAddress): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...addr, savedAt: new Date().toISOString() })
    );
    window.dispatchEvent(new CustomEvent(ADDRESS_UPDATED_EVENT, { detail: addr }));
  } catch {}
}

export function clearAddress(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(ADDRESS_UPDATED_EVENT, { detail: null }));
}

/** Format alamat lengkap untuk dikirim ke pesan WA */
export function formatAddressForWA(addr: UserAddress): string {
  const lines: string[] = [];
  if (addr.name) lines.push(`Nama: ${addr.name}`);
  if (addr.phone) lines.push(`WhatsApp: ${addr.phone}`);
  if (addr.address) lines.push(`Alamat: ${addr.address}`);
  return lines.join("\n");
}
