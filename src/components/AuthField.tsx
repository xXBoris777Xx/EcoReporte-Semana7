import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ReturnKeyTypeOptions,
} from "react-native";
import { Colores } from "@/constants/colores";

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secure?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: "email" | "name" | "password" | "new-password" | "off";
  autoCapitalize?: "none" | "words";
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
};

export function AuthField({
  label,
  value,
  onChangeText,
  placeholder,
  secure = false,
  keyboardType = "default",
  autoComplete = "off",
  autoCapitalize = "none",
  returnKeyType = "next",
  onSubmitEditing,
}: Props) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <View style={styles.grupo}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.campo}>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          keyboardType={keyboardType}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor="#89A8A2"
          returnKeyType={returnKeyType}
          secureTextEntry={secure && !mostrar}
          selectionColor={Colores.acento}
          style={styles.input}
          value={value}
        />
        {secure && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"}
            onPress={() => setMostrar((actual) => !actual)}
            style={styles.botonMostrar}
          >
            <Text style={styles.textoMostrar}>{mostrar ? "Ocultar" : "Mostrar"}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { marginBottom: 14 },
  label: { color: Colores.primario, fontSize: 12, fontWeight: "800", marginBottom: 7 },
  campo: {
    alignItems: "center",
    backgroundColor: "#F4FBF8",
    borderColor: "#D8EDE6",
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 50,
    paddingHorizontal: 12,
  },
  input: { color: Colores.texto, flex: 1, fontSize: 14, minHeight: 48, paddingVertical: 8 },
  botonMostrar: { paddingHorizontal: 4, paddingVertical: 9 },
  textoMostrar: { color: Colores.primario, fontSize: 11, fontWeight: "800" },
});
