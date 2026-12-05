import type { PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { Markdown } from "@getpaseo/plugin/client/ui";
import { ActivityIndicator, Text, View } from "react-native";
import type { DiagramData, TextData } from "../shared/diagram";
import { DiagramFrame, canRenderHtml } from "./web";

export function DiagramText({ item }: PluginTimelineItemProps<TextData>) {
  return <Markdown>{item.data.text}</Markdown>;
}

export function DiagramFigure({ item, theme }: PluginTimelineItemProps<DiagramData>) {
  const { colors } = theme;
  const { html, closed } = item.data;

  if (!closed) {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 8 }}>
        <ActivityIndicator color={colors.foregroundMuted} />
        <Text style={{ color: colors.foregroundMuted }}>그림 그리는 중…</Text>
      </View>
    );
  }
  if (!canRenderHtml) {
    return (
      <Text style={{ color: colors.foregroundMuted, marginVertical: 8 }}>
        (그림은 데스크톱·웹 앱에서 보입니다)
      </Text>
    );
  }
  return (
    <View style={{ marginVertical: 8, maxWidth: 860 }}>
      <DiagramFrame
        html={html}
        vars={{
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
        }}
      />
    </View>
  );
}
