import { ImageManipulator, SaveFormat } from "expo-image-manipulator"

// Firestore documents are limited to 1 MiB, so we keep the photo well under that.
const MAX_WIDTH = 800
const QUALITY = 0.5
const MAX_DATA_URI_LENGTH = 900_000

// Shrinks a camera photo and returns it as a data URI that can be stored in Firestore.
export async function compressToDataUri(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri)
  context.resize({ width: MAX_WIDTH })
  const rendered = await context.renderAsync()
  const result = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: QUALITY,
    base64: true
  })

  if (!result.base64) throw new Error("Could not process the photo.")

  const dataUri = `data:image/jpeg;base64,${result.base64}`
  if (dataUri.length > MAX_DATA_URI_LENGTH) {
    throw new Error("Photo is too large. Try again with better framing.")
  }
  return dataUri
}