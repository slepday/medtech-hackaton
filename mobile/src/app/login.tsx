import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowRight, Eye, EyeOff, KeyRound, MessageCircle, ShieldCheck } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { formatPhone } from "@/lib/format";
import { Button, Notice, Row, Segmented, T } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";
import type { Role } from "@/lib/types";

const ACCOUNTS = [
  { role: "patient" as Role, phone: "+7 777 788 8888", password: "n65E7759", name: "Пациент · Петров Кирилл" },
  { role: "doctor" as Role, phone: "+7 999 123 45 61", password: "demo1234", name: "Врач · Аладинский Вячеслав" },
  { role: "doctor" as Role, phone: "+7 999 123 45 63", password: "demo1234", name: "Врач · два филиала" },
  { role: "doctor" as Role, phone: "+7 999 123 45 65", password: "demo1234", name: "Врач · MD-2" },
];

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const loginPassword = useSession((s) => s.loginPassword);
  const requestOtp = useSession((s) => s.requestOtp);
  const loginOtp = useSession((s) => s.loginOtp);
  const loading = useSession((s) => s.loading);

  const [role, setRole] = useState<Role>("patient");
  const [otpMode, setOtpMode] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [demoCode, setDemoCode] = useState<string | undefined>();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (phone.replace(/\D/g, "").length < 11) {
      setError("Введите номер полностью");
      return;
    }
    try {
      if (otpMode) {
        if (!codeSent) {
          const demo = await requestOtp(phone);
          setDemoCode(demo);
          setCodeSent(true);
          return;
        }
        await loginOtp(phone, code, role);
      } else {
        await loginPassword(phone, password, role);
      }
      router.replace(role === "doctor" ? "/doctor" : "/");
    } catch (e: any) {
      setError(e.message || "Не удалось войти");
    }
  }

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: space(10) }} keyboardShouldPersistTaps="handled">
          <LinearGradient
            colors={["#FFE9F3", "#FAF8F2"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.4, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + space(5) }]}
          >
            <Row gap={2.5}>
              <View style={styles.logo}>
                <T style={{ color: colors.white, fontFamily: font.extrabold, fontSize: 18 }}>M</T>
              </View>
              <View>
                <T variant="h3" style={{ letterSpacing: -0.3 }}>MyDoc</T>
                <T variant="caption" tone="muted">МЦ доктора Аладинской</T>
              </View>
            </Row>

            <T variant="display" style={{ marginTop: space(10), maxWidth: 300 }}>
              Запись, результаты и документы — в телефоне
            </T>
            <T variant="small" tone="soft" style={{ marginTop: space(3), maxWidth: 280 }}>
              Онлайн-запись 24/7, история приёмов и протоколы исследований в одном приложении.
            </T>
          </LinearGradient>

          <View style={{ paddingHorizontal: space(5) }}>
            <View style={styles.card}>
              <Segmented
                options={[
                  { key: "patient", label: "Пациент" },
                  { key: "doctor", label: "Врач" },
                ]}
                value={role}
                onChange={(next) => {
                  setRole(next);
                  setError(null);
                  setOtpMode(false);
                  setCodeSent(false);
                }}
              />

              <View style={{ marginTop: space(6) }}>
                <T variant="small" tone="soft" style={{ marginBottom: space(2) }}>
                  Номер телефона
                </T>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={styles.input}
                    placeholder="+7 777 000 00 00"
                    placeholderTextColor={colors.faint}
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={(v) => setPhone(formatPhone(v))}
                  />
                </View>

                {!otpMode ? (
                  <>
                    <T variant="small" tone="soft" style={{ marginTop: space(4), marginBottom: space(2) }}>
                      Пароль
                    </T>
                    <View style={styles.inputWrap}>
                      <TextInput
                        style={styles.input}
                        placeholder="Пароль из WhatsApp"
                        placeholderTextColor={colors.faint}
                        secureTextEntry={!showPassword}
                        value={password}
                        onChangeText={setPassword}
                      />
                      <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                        {showPassword ? (
                          <EyeOff size={19} color={colors.muted} strokeWidth={1.8} />
                        ) : (
                          <Eye size={19} color={colors.muted} strokeWidth={1.8} />
                        )}
                      </Pressable>
                    </View>
                  </>
                ) : codeSent ? (
                  <>
                    <T variant="small" tone="soft" style={{ marginTop: space(4), marginBottom: space(2) }}>
                      Код из WhatsApp
                    </T>
                    <View style={styles.inputWrap}>
                      <KeyRound size={18} color={colors.muted} strokeWidth={1.8} />
                      <TextInput
                        style={styles.input}
                        placeholder="4 цифры"
                        placeholderTextColor={colors.faint}
                        keyboardType="number-pad"
                        maxLength={4}
                        value={code}
                        onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 4))}
                      />
                    </View>
                  </>
                ) : null}

                {demoCode ? (
                  <View style={styles.codeHint}>
                    <T variant="caption" tone="soft">Демо-код</T>
                    <T variant="h3" tone="primary">{demoCode}</T>
                  </View>
                ) : null}

                {error ? (
                  <View style={{ marginTop: space(4) }}>
                    <Notice text={error} tone="danger" />
                  </View>
                ) : null}

                <Button
                  title={otpMode && !codeSent ? "Получить код" : "Войти"}
                  icon={ArrowRight}
                  loading={loading}
                  onPress={() => void submit()}
                  style={{ marginTop: space(6) }}
                />

                {role === "doctor" ? (
                  <Pressable
                    onPress={() => {
                      setOtpMode((v) => !v);
                      setCodeSent(false);
                      setError(null);
                    }}
                    style={styles.linkRow}
                  >
                    <MessageCircle size={16} color={colors.primary} strokeWidth={1.8} />
                    <T variant="small" tone="primary">
                      {otpMode ? "Войти по паролю" : "Войти по коду из WhatsApp"}
                    </T>
                  </Pressable>
                ) : (
                  <T variant="caption" tone="muted" style={{ textAlign: "center", marginTop: space(4) }}>
                    Пароль создаётся клиникой при первой записи и приходит в WhatsApp
                  </T>
                )}
              </View>
            </View>

            <View style={styles.demoBlock}>
              <Row gap={2}>
                <ShieldCheck size={14} color={colors.muted} strokeWidth={1.8} />
                <T variant="caption" tone="muted">Тестовые доступы для проверки</T>
              </Row>
              <View style={{ marginTop: space(3), gap: space(1) }}>
                {ACCOUNTS.map((account) => (
                  <Pressable
                    key={account.phone + account.name}
                    onPress={() => {
                      setRole(account.role);
                      setOtpMode(false);
                      setCodeSent(false);
                      setPhone(account.phone);
                      setPassword(account.password);
                      setError(null);
                    }}
                    style={styles.demoRow}
                  >
                    <T variant="caption" tone="soft" style={{ flex: 1 }}>{account.name}</T>
                    <T variant="caption" tone="muted">{account.phone}</T>
                  </Pressable>
                ))}
              </View>
            </View>

            <T variant="caption" tone="muted" style={{ textAlign: "center", marginTop: space(6), lineHeight: 16 }}>
              Данные защищены. Приложение не заменяет консультацию врача.
            </T>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  hero: {
    paddingHorizontal: space(5),
    paddingBottom: space(10),
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space(5),
    marginTop: -space(8),
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(2),
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: space(4),
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: space(2),
  },
  codeHint: {
    marginTop: space(4),
    padding: space(3),
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  linkRow: {
    marginTop: space(4),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space(2),
  },
  demoBlock: {
    marginTop: space(6),
    padding: space(4),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceWarm,
  },
  demoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: space(1.5),
  },
});
