// Chốt đầu vào của bước đăng ký. Tệp thuần, không nhập gì, để bộ kiểm ở gốc kho chạy được
// (`config.ts` nhập lucid + dotenv, chỉ có trong scripts/node_modules).

export interface ResolvedHex { value: string; source: "env" | "placeholder" }

/**
 * Policy ghi vào `accepted_assets`, đưa cho van chế độ THẬT. Policy mẫu lọt qua là hồ sơ nhận
 * một token không tồn tại. Hồ sơ nào cũng khai LAMP.
 */
export function policyLiveParams(
  lamp: ResolvedHex,
): { name: string; value: string; placeholder: boolean }[] {
  return [{ name: "lamp_policy", value: lamp.value, placeholder: lamp.source !== "env" }];
}

/**
 * Bước 3 lấy authority từ registry.json (ảnh chụp bước 2). Biến môi trường khác ảnh chụp thì NÉM:
 * im lặng bỏ qua là để người vận hành tưởng biến đó có tác dụng.
 */
export function assertAuthorityMatchesSnapshot(env: ResolvedHex, snapshotAuthority: string): void {
  if (env.source !== "env" || env.value === snapshotAuthority.toLowerCase()) return;
  throw new Error(
    `REG-AUTH-SNAPSHOT: biến REGISTRY_AUTHORITY (${env.value}) khác authority trong registry.json `
    + `(${snapshotAuthority}). Bước 3 dùng ảnh chụp của bước 2: chạy lại 'npm run deploy-registry' `
    + `với authority mới, hoặc bỏ biến đó.`,
  );
}
