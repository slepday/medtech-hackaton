import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowRight, Eye, EyeOff, KeyRound, MessageCircle } from "lucide-react-native";
import { useSession } from "@/lib/session";
import { getApiBaseUrl, saveApiBaseUrl } from "@/lib/server";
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
  const [serverOpen, setServerOpen] = useState(false);
  const [serverValue, setServerValue] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSaving, setServerSaving] = useState(false);
  const [serverState, setServerState] = useState<"checking" | "ok" | "down">("checking");
  const [serverPing, setServerPing] = useState(0);

  useEffect(() => {
    let alive = true;
    setServerState("checking");
    (async () => {
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 9000);
          const res = await fetch(`${getApiBaseUrl()}/health`, { signal: controller.signal });
          clearTimeout(timer);
          if (res.ok) {
            if (alive) setServerState("ok");
            return;
          }
        } catch {
          /* холодный старт Render — пробуем ещё */
        }
        if (!alive) return;
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
      if (alive) setServerState("down");
    })();
    return () => {
      alive = false;
    };
  }, [serverPing]);

  function openServer() {
    setServerValue(getApiBaseUrl());
    setServerError(null);
    setServerOpen(true);
  }

  async function applyServer() {
    let url = serverValue.trim();
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      new URL(url);
    } catch {
      setServerError("Некорректный адрес");
      return;
    }
    setServerSaving(true);
    setServerError(null);
    try {
      const res = await fetch(`${url.replace(/\/+$/, "")}/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await saveApiBaseUrl(url);
      setServerOpen(false);
      setServerPing((v) => v + 1);
      if (Platform.OS !== "web") Alert.alert("Готово", "Адрес сервера сохранён. Войдите снова.");
    } catch (e: any) {
      setServerError(`Сервер не отвечает: ${e.message || "ошибка сети"}`);
    } finally {
      setServerSaving(false);
    }
  }

  async function submit() {
    setError(null);
    setServerState("checking");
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
      if (e?.code === "network" || e?.code === "timeout") {
        setError("Сервер просыпается. Подождите 30 секунд и нажмите «Войти» ещё раз.");
        setServerState("down");
      } else {
        setError(e.message || "Не удалось войти");
      }
    }
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: space(10) }} keyboardShouldPersistTaps="handled">
          <View style={{ paddingHorizontal: space(5), paddingTop: space(6) }}>
            <Image source={require("../../assets/logo.png")} style={styles.logo} resizeMode="contain" />
            <T variant="caption" tone="muted" style={{ marginTop: space(4) }}>
              Личный кабинет пациента и врача
            </T>
            <T variant="h1" style={{ marginTop: space(2) }}>
              Вход по номеру телефона
            </T>
          </View>

          <View style={{ paddingHorizontal: space(5), marginTop: space(7) }}>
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

            {serverState === "checking" ? (
              <View style={{ marginBottom: space(3) }}>
                <T variant="caption" tone="muted">Подключаемся к серверу…</T>
              </View>
            ) : null}

            {serverState === "down" ? (
              <View style={{ marginBottom: space(4) }}>
                <Notice text={`Сервер недоступен: ${getApiBaseUrl().replace(/^https?:\/\//, "")}`} tone="danger" />
                <Pressable onPress={openServer} style={{ marginTop: space(2) }}>
                  <T variant="caption" tone="primary">Указать другой адрес сервера</T>
                </Pressable>
              </View>
            ) : null}

            <View style={{ marginTop: space(6) }}>
              <T variant="small" tone="soft" style={{ marginBottom: space(2) }}>
                Телефон, привязанный к клинике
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
                  {error.includes("Нет связи") ? (
                    <Pressable onPress={openServer} style={{ marginTop: space(2) }}>
                      <T variant="caption" tone="primary">Изменить адрес сервера</T>
                    </Pressable>
                  ) : null}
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
                  Пароль создаёт клиника при первой записи и присылает в WhatsApp
                </T>
              )}
            </View>

            <View style={styles.demo}>
              <T variant="label" tone="muted">Демо-доступы для проверки</T>
              <View style={{ marginTop: space(2) }}>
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

            <T variant="caption" tone="muted" style={{ marginTop: space(6), lineHeight: 16 }}>
              МЦ доктора Аладинской · г. Петропавловск, ул. Интернациональная, 90{"\n"}
              +7 (7152) 500-999
            </T>

            <Pressable
              onPress={openServer}
              style={{ marginTop: space(4) }}
            >
              <T variant="caption" tone="muted">
                Сервер: {getApiBaseUrl().replace(/^https?:\/\//, "")} · <T variant="caption" tone="primary">изменить</T>
              </T>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={serverOpen} transparent animationType="fade" onRequestClose={() => setServerOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <T variant="h3">Адрес сервера</T>
            <T variant="caption" tone="muted" style={{ marginTop: space(2), lineHeight: 16 }}>
              Например, https://mydoc-bff.onrender.com или адрес туннеля.
            </T>
            <TextInput
              style={styles.modalInput}
              value={serverValue}
              onChangeText={setServerValue}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://…"
              placeholderTextColor={colors.faint}
            />
            {serverError ? (
              <View style={{ marginTop: space(3) }}>
                <Notice text={serverError} tone="danger" />
              </View>
            ) : null}
            <Row gap={2} justify="flex-end" style={{ marginTop: space(4) }}>
              <Button title="Отмена" variant="secondary" compact onPress={() => setServerOpen(false)} />
              <Button title="Сохранить" compact loading={serverSaving} onPress={() => void applyServer()} />
            </Row>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  logo: { width: 240, height: 82 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: space(2),
    minHeight: 52,
    borderRadius: radius.sm,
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
    borderRadius: radius.sm,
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
  demo: { marginTop: space(8), borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space(4) },
  demoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: space(2.5),
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "center",
    paddingHorizontal: space(5),
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: space(5),
  },
  modalInput: {
    marginTop: space(4),
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: space(4),
    fontFamily: font.medium,
    fontSize: 15,
    color: colors.ink,
  },
});
