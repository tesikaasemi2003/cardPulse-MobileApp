import { DocumentType } from "@/types/document"

export const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: "license", label: "Driving license" },
  { value: "passport", label: "Passport" },
  { value: "nic", label: "NIC / ID" },
  { value: "insurance", label: "Insurance" },
  { value: "emission", label: "Emission test" },
  { value: "membership", label: "Membership" },
  { value: "subscription", label: "Subscription" },
  { value: "other", label: "Other" }
]

export function getTypeLabel(type: DocumentType): string {
  return DOCUMENT_TYPES.find((t) => t.value === type)?.label ?? "Other"
}