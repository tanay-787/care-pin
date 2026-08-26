import { Text, View, StyleSheet, ActivityIndicator } from "react-native";
import { trpc } from "@/utils/trpc";

export default function Index() {
  const { data: health, isLoading } = trpc.health.useQuery();
  const { data: greeting } = trpc.greet.useQuery({ name: "Sister Sunita" });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CarePin Nurse App</Text>
      <Text style={styles.subtitle}>tRPC v11 Mobile Connection</Text>

      <View style={styles.card}>
        <Text style={styles.label}>tRPC Status:</Text>
        {isLoading ? (
          <ActivityIndicator color="#0f766e" />
        ) : (
          <Text style={styles.status}>{health?.status?.toUpperCase() || "READY"}</Text>
        )}

        <Text style={styles.serverMessage}>{health?.message || "Connected to @carepin/api"}</Text>
        {greeting && <Text style={styles.greeting}>{greeting.greeting}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  label: {
    fontSize: 13,
    color: "#64748b",
    marginBottom: 4,
  },
  status: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0f766e",
    marginBottom: 8,
  },
  serverMessage: {
    fontSize: 13,
    color: "#334155",
    fontFamily: "monospace",
    marginTop: 4,
  },
  greeting: {
    fontSize: 13,
    color: "#0284c7",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
});
