import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/form";

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <Input {...props} />;
}
