import React from "react";
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";

export interface InputProps extends TextInputProps {
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  iconLeft,
  iconRight,
  style,
  ...props
}) => {
  return (
    <View style={styles.container}>
      {iconLeft && <View style={styles.iconLeft}>{iconLeft}</View>}
      <TextInput
        style={[
          styles.input,
          iconLeft ? { paddingLeft: 34 } : undefined,
          iconRight ? { paddingRight: 34 } : undefined,
          style,
        ]}
        placeholderTextColor="#94A3B8"
        {...props}
      />
      {iconRight && <View style={styles.iconRight}>{iconRight}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
    width: "100%",
    justifyContent: "center",
  },
  input: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    fontSize: 13,
    color: "#0F172A",
  },
  iconLeft: {
    position: "absolute",
    left: 10,
    zIndex: 1,
  },
  iconRight: {
    position: "absolute",
    right: 10,
    zIndex: 1,
  },
});
