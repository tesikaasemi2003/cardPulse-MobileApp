// Turns Firebase Auth error codes into messages a user can understand
export function getAuthErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code

  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look right."
    case "auth/missing-password":
      return "Please enter your password."
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password."
    case "auth/email-already-in-use":
      return "An account with this email already exists."
    case "auth/weak-password":
      return "Password must be at least 6 characters."
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again."
    case "auth/network-request-failed":
      return "No internet connection. Check your network and try again."
    default:
      return "Something went wrong. Please try again."
  }
}