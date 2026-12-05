import type { PluginTheme } from "@getpaseo/plugin";
import type { PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { Markdown } from "@getpaseo/plugin/client/ui";
import { ActivityIndicator, Text, View } from "react-native";
import type { DiagramData, TextData } from "../shared/diagram";
import type { ThemeVars } from "../shared/document";
import { DiagramImage } from "./native-image";
import { DiagramFrame, canRenderHtml } from "./web";

export function DiagramText({ item }: PluginTimelineItemProps<TextData>) {
  return <Markdown>{item.data.text}</Markdown>;
}

export function DiagramFigure({
  item,
  theme,
}: PluginTimelineItemProps<DiagramData>) {
  const { colors } = theme;
  const { html, closed } = item.data;

  if (!closed) {
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          marginVertical: 8,
        }}
      >
        <ActivityIndicator color={colors.foregroundMuted} />
        <Text style={{ color: colors.foregroundMuted }}>그림 그리는 중…</Text>
      </View>
    );
  }
  if (!canRenderHtml)
    return <DiagramImage html={html} vars={themeVars(theme)} theme={theme} />;
  return (
    <View style={{ marginVertical: 8, maxWidth: 860 }}>
      <DiagramFrame html={html} vars={themeVars(theme)} />
    </View>
  );
}

const varsCache = new WeakMap<PluginTheme["colors"], ThemeVars>();

/** Theme colors as CSS variables. Cached per palette so the frame and query keys stay stable. */
function themeVars(theme: PluginTheme): ThemeVars {
  const colors = theme.colors;
  const cached = varsCache.get(colors);
  if (cached) return cached;
  const vars: ThemeVars = {
    bg: colors.surface0,
    surface: colors.surface1,
    surface2: colors.surface2,
    border: colors.border,
    fg: colors.foreground,
    muted: colors.foregroundMuted,
    accent: colors.accent,
    "accent-fg": colors.accentForeground,
    ok: colors.statusSuccess,
    warn: colors.statusWarning,
    bad: colors.statusDanger,
  };
  varsCache.set(colors, vars);
  return vars;
}
