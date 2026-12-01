import {ipcRenderer} from "../typed-ipc-renderer.ts";

export const connectivityError: string[] = [
  "ERR_INTERNET_DISCONNECTED",
  "ERR_PROXY_CONNECTION_FAILED",
  "ERR_CONNECTION_RESET",
  "ERR_NOT_CONNECTED",
  "ERR_NAME_NOT_RESOLVED",
  "ERR_NETWORK_CHANGED",
  "ERR_CERT_COMMON_NAME_INVALID",
  "ERR_CERT_DATE_INVALID",
  "ERR_CERT_AUTHORITY_INVALID",
  "ERR_CERT_WEAK_SIGNATURE_ALGORITHM",
  "ERR_CERT_REVOKED",
  "ERR_SSL_VERSION_OR_CIPHER_MISMATCH",
];

const userAgent = ipcRenderer.sendSync("fetch-user-agent");

export function getUserAgent(): string {
  return userAgent;
}
