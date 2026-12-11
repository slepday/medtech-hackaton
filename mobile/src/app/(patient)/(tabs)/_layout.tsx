import { Tabs } from "expo-router";
import { CalendarDays, FolderOpen, Home, User } from "lucide-react-native";
import { colors, font, size } from "@/theme";

export default function PatientTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: size.caption - 1 },
        tabBarStyle: {
          height: 68,
          paddingTop: 8,
          paddingBottom: 10,
          borderTopColor: colors.line,
          backgroundColor: colors.surface,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Главная",
          tabBarIcon: ({ color }) => <Home size={21} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: "Записи",
          tabBarIcon: ({ color }) => <CalendarDays size={21} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tabs.Screen
        name="records"
        options={{
          title: "Документы",
          tabBarIcon: ({ color }) => <FolderOpen size={21} color={color} strokeWidth={1.9} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Профиль",
          tabBarIcon: ({ color }) => <User size={21} color={color} strokeWidth={1.9} />,
        }}
      />
    </Tabs>
  );
}
