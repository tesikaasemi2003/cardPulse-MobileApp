import { CameraView, useCameraPermissions } from "expo-camera"
import { useRef, useState } from "react"
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native"

interface Props {
  visible: boolean
  onClose: () => void
  onCapture: (uri: string) => Promise<void> | void
}

export default function CameraModal({ visible, onClose, onCapture }: Props) {
  const cameraRef = useRef<CameraView>(null)
  const [permission, requestPermission] = useCameraPermissions()
  const [busy, setBusy] = useState(false)

  const takePhoto = async () => {
    if (!cameraRef.current || busy) return
    setBusy(true)
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 })
      await onCapture(photo.uri)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {!permission ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : !permission.granted ? (
          <View style={styles.permission}>
            <Text style={styles.permissionText}>
              CardPulse needs camera access to scan your documents.
            </Text>
            <Pressable style={styles.primary} onPress={requestPermission}>
              <Text style={styles.primaryText}>Allow camera</Text>
            </Pressable>
            <Pressable onPress={onClose}>
              <Text style={styles.link}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <CameraView ref={cameraRef} style={styles.camera} facing="back" />
            <View style={styles.controls}>
              <Pressable onPress={onClose} disabled={busy}>
                <Text style={styles.link}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.shutterOuter} onPress={takePhoto} disabled={busy}>
                {busy ? (
                  <ActivityIndicator color="#208AEF" />
                ) : (
                  <View style={styles.shutterInner} />
                )}
              </Pressable>
              <View style={styles.spacer} />
            </View>
          </>
        )}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000", justifyContent: "center" },
  camera: { flex: 1 },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingVertical: 28,
    backgroundColor: "#000000"
  },
  spacer: { width: 56 },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center"
  },
  shutterInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#FFFFFF" },
  permission: { alignItems: "center", gap: 16, padding: 32 },
  permissionText: { color: "#FFFFFF", fontSize: 16, textAlign: "center" },
  primary: {
    backgroundColor: "#208AEF",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  link: { color: "#FFFFFF", fontSize: 16 }
})