import * as LocalAuthentication from "expo-local-authentication"
import * as SecureStore from "expo-secure-store"

// Keychain (iOS) / Keystore (Android) via SecureStore, never plain AsyncStorage
const LOCK_KEY = "vault_lock_enabled"

export async function readLockPreference(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(LOCK_KEY)) === "1"
  } catch {
    return false
  }
}

export async function saveLockPreference(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(LOCK_KEY, enabled ? "1" : "0")
}

// True when the phone has biometric hardware AND a face / fingerprint is set up
export async function isBiometricAvailable(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync()
  if (!hasHardware) return false
  return LocalAuthentication.isEnrolledAsync()
}

export interface AuthResult {
  success: boolean
  error?: string
}

// Shows the system prompt (Face ID / Touch ID / fingerprint, with passcode as fallback)
export async function authenticate(prompt = "Unlock CardPulse"): Promise<AuthResult> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: prompt,
    cancelLabel: "Cancel",
    fallbackLabel: "Use passcode"
  })
  return result.success ? { success: true } : { success: false, error: result.error }
}