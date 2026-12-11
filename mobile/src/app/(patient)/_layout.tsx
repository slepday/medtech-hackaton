import { Redirect, Stack } from "expo-router";
import { useSession } from "@/lib/session";
import { colors } from "@/theme";

export default function PatientLayout() {
  const token = useSession((s) => s.token);
  const role = useSession((s) => s.role);

  if (!token) return <Redirect href="/login" />;
  if (role === "doctor") return <Redirect href="/doctor" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
  );
}
