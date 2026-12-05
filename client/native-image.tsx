import type { PluginTheme } from "@getpaseo/plugin";
import { useRpc } from "@getpaseo/plugin/client";
import { Modal, ScrollView } from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import { renderDiagramRpc, type ThemeVars } from "../shared/document";

/** Width buckets keep the render cache useful across small layout changes. */
function bucket(width: number): number {
  return Math.max(240, Math.min(1200, Math.floor(width / 40) * 40));
}

/** Diagram rendered to PNG by the daemon, for iOS and Android where HTML cannot be shown. */
export function DiagramImage({ html, vars, theme }: { html: string; vars: ThemeVars; theme: PluginTheme }) {
  const { colors } = theme;
  const [width, setWidth] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const render = useRpc(renderDiagramRpc);
  const renderWidth = width > 0 ? bucket(width) : 0;
  const query = useQuery({
    queryKey: ["inline-diagram", html, vars, renderWidth],
    queryFn: () => render({ html, vars, width: renderWidth }),
    enabled: renderWidth > 0,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: 1,
  });
  const data = query.data;
  const uri = data ? `data:image/png;base64,${data.png}` : null;

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ marginVertical: 8, width: "100%" }}>
      {query.isError ? (
        <Text style={{ color: colors.statusDanger }}>
          그림을 불러오지 못했어요: {query.error instanceof Error ? query.error.message : String(query.error)}
        </Text>
      ) : !uri || !data ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 }}>
          <ActivityIndicator color={colors.foregroundMuted} />
          <Text style={{ color: colors.foregroundMuted }}>그림 불러오는 중…</Text>
        </View>
      ) : (
        <>
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="그림 크게 보기"
            onPress={() => setZoomed(true)}
          >
            <Image
              source={{ uri }}
              resizeMode="contain"
              style={{ width: "100%", aspectRatio: data.width / data.height, borderRadius: 6 }}
            />
            {data.width > renderWidth ? (
              <Text style={{ color: colors.foregroundMuted, fontSize: 12, marginTop: 4 }}>
                탭하면 크게 볼 수 있어요
              </Text>
            ) : null}
          </Pressable>
          <Modal title="그림" open={zoomed} onOpenChange={setZoomed}>
            <Modal.Content scrollable={false} contentContainerStyle={{ padding: 0 }}>
              <ScrollView
                horizontal
                maximumZoomScale={4}
                minimumZoomScale={1}
                contentContainerStyle={{ padding: 12 }}
              >
                <ScrollView maximumZoomScale={4} minimumZoomScale={1}>
                  <Image
                    source={{ uri }}
                    resizeMode="contain"
                    style={{ width: data.width, height: data.height }}
                  />
                </ScrollView>
              </ScrollView>
            </Modal.Content>
          </Modal>
        </>
      )}
    </View>
  );
}
