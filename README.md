# CardPulse

CardPulse is an Android app (React Native + Expo) that keeps track of your important
documents and cards, such as a driving licence, passport, insurance, emission test or
subscription, and **reminds you before they expire**.

> Use dummy documents when testing. Do not upload real ID photos.

## Features

| Feature | How it works |
|---|---|
| **Accounts** | Email + password sign-up and login (Firebase Authentication). Each user only sees their own documents. |
| **Document CRUD** | Add, view, edit and delete documents (title, type, expiry date, notes, photo). Stored in Cloud Firestore at `users/{uid}/documents`, with a real-time listener. |
| **Camera** | Take a photo of a document. The image is resized and compressed before it is saved. |
| **OCR auto-fill** | Google Gemini reads the photo and fills in the title, type and expiry date. You can still edit the result. |
| **Expiry reminders** | Local notifications are scheduled 30, 7 and 1 day before expiry (at 9:00). They are cancelled and rescheduled when a document is edited or deleted. |
| **Calendar** | Optionally adds the expiry date as an event in the device calendar. |
| **Biometric lock** | Optional fingerprint / face lock. The app locks when it goes to the background. The setting is kept in the secure keystore (`expo-secure-store`). |

## Tech stack

- Expo SDK 58, React Native 0.88, TypeScript, Expo Router (file-based routing)
- Firebase Authentication and Cloud Firestore
- `expo-image-picker` (camera) and `expo-image-manipulator` (compression)
- `expo-notifications`, `expo-calendar`, `expo-local-authentication`, `expo-secure-store`
- Google Gemini API (OCR)
- EAS Build for the Android APK

## Project structure

```
src/
  app/            Screens (Expo Router): (auth), (tabs), document/form
  components/     AppButton, AppInput, DocumentCard, CameraModal, LockOverlay, DateField
  context/        AuthContext, DocumentsContext, LockContext
  services/       firebase, documentService, notificationService, calendarService,
                  biometricService, ocrService
  utils/          dates, documentTypes, imageUtils, authErrors
  types/          document types
```

## Setup

### 1. Install

```bash
npm install
```

### 2. Firebase

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. **Authentication** -> Sign-in method -> enable **Email/Password**.
3. **Firestore Database** -> create a database.
4. Add a **Web app** and copy its config values.
5. Use these Firestore rules so users can only access their own data:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/documents/{docId} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

### 3. Environment variables

Copy `.env.example` to `.env` and fill in all 8 values (6 Firebase + Gemini key + Gemini model).
Get a Gemini key from [Google AI Studio](https://aistudio.google.com/apikey).

### 4. Run in development

```bash
npx expo start
```

This project uses `expo-dev-client`, so run it on an emulator or device with a development build.

## Build the APK (EAS)

1. Add the same 8 variables to the **Preview** environment on expo.dev (project -> Environment variables).
2. Run:

```bash
npx eas-cli@latest build --profile preview --platform android
```

3. When the build finishes, download the `.apk` from expo.dev -> Builds.

## Test on the Android Studio emulator

1. Create a Pixel device with an **API 34 or 35** system image
   (Device Manager -> Create Device). In Advanced Settings set **Camera -> Back: Webcam0** (or VirtualScene).
2. In the emulator, set a screen lock PIN, then enroll a fingerprint
   (Settings -> Security & privacy -> Device unlock -> Fingerprint).
   When asked to touch the sensor, use the emulator's **Extended controls (⋮) -> Fingerprint -> Touch the sensor**.
3. Install the APK: drag the `.apk` onto the emulator window, or
   `adb install -r path\to\app.apk`.

### Test checklist

| # | Test | Expected |
|---|---|---|
| 1 | Register | Account is created, you land on the documents list |
| 2 | Login, add / edit / delete a document | Changes appear immediately in the list |
| 3 | Camera | Permission prompt, photo is taken and shown as a thumbnail |
| 4 | Notifications | Settings -> test notification (Android 13+ asks for permission) |
| 5 | Calendar | "Add to calendar" creates an event in the Calendar app |
| 6 | Biometric lock | Turn it on, send the app to the background, reopen: fingerprint prompt |
| 7 | OCR auto-fill | Photo of a dummy document fills in the fields |

### Screenshots

All screenshots were taken on the Android Studio emulator (Pixel 8) using dummy data.

01.Create an account with a name, email and password (with confirmation). Authentication is handled by Firebase.
<img width="1080" height="2400" alt="Screenshot_20261211_093517" src="https://github.com/user-attachments/assets/6795d62d-8617-4e6f-8b5d-b0438ec9da0a" />

02. Log in with email and password to open your own document vault. Each user only sees their own documents.
   <img width="1080" height="2400" alt="Screenshot_20261211_091816" src="https://github.com/user-attachments/assets/b2ea480e-d055-4013-95e3-95d711ad3315" />

03. Every document shows its photo, type and expiry date, plus a colour-coded status: red for expired ("Expired 10 days ago"), green when it is still valid ("Expires in 232 days"). The header counts how many need attention. The + button adds a document and the bin icon deletes one.
   <img width="1080" height="2400" alt="Screenshot_20261211_091901" src="https://github.com/user-attachments/assets/5bbff616-5340-49f3-8475-3eb74ca5baa3" />

04. Scan the document with the camera, then enter a title, choose a type, set the expiry date, optionally add the expiry to the phone calendar, and add notes.
   <img width="1080" height="2400" alt="Screenshot_20261211_091931" src="https://github.com/user-attachments/assets/d013ccc7-fef6-47ee-a735-1ba80d2a42ac" />

05. CardPulse sends local notifications to remind you before a document expires. This screenshot shows the test reminder from the Settings screen on the lock         screen.
   <img width="1080" height="2400" alt="Screenshot_20261211_093701" src="https://github.com/user-attachments/assets/2b859d73-0e4c-4b05-aabd-509646a0bda5" />

06. When biometric lock is on, the app locks as soon as it goes to the background. The lock screen offers Unlock, or Log out instead.
   <img width="1080" height="2400" alt="Screenshot_20261211_091711" src="https://github.com/user-attachments/assets/d5b5d829-2191-46c6-a6ac-0162e3bdb6e3" />

07. Unlocking uses the device fingerprint prompt, with the device PIN as a fallback.
   <img width="1080" height="2400" alt="Screenshot_20261211_093755" src="https://github.com/user-attachments/assets/8ff00603-2656-49cd-adf1-c005701ff577" />


## Security notes

- `EXPO_PUBLIC_*` variables are compiled into the app, so the **Gemini key can be extracted from the APK**.
  This is acceptable for a prototype, but restrict the key's quota in Google AI Studio. A production app
  should call Gemini through a backend (for example a Firebase Cloud Function).
- Photos are stored as compressed base64 strings inside Firestore documents (no Firebase Storage needed),
  so each document must stay under Firestore's 1 MiB limit. Images are compressed for this reason.
- Never commit `.env`. It is already listed in `.gitignore`.
