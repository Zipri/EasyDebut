import React, { useRef } from "react";
import { ScrollView, ScrollViewProps } from "react-native";

export type Positions = Map<string, number>;
type Props = ScrollViewProps & { positions: Positions; page: string };
export function RememberedList(props: Props) {
  return <List key={props.page} {...props} />;
}
function List({ positions, page, ...rest }: Props) {
  const ref = useRef<ScrollView>(null);
  const target = useRef(positions.get(page) ?? 0);
  const pending = useRef(target.current > 0);
  const viewport = useRef(0),
    content = useRef(0);
  function restore() {
    if (
      !pending.current ||
      !viewport.current ||
      !content.current ||
      !ref.current
    )
      return;
    const y = Math.min(
      target.current,
      Math.max(0, content.current - viewport.current),
    );
    pending.current = false;
    ref.current.scrollTo({ y, animated: false });
  }
  return (
    <ScrollView
      {...rest}
      ref={ref}
      scrollEventThrottle={16}
      onLayout={(e) => {
        viewport.current = e.nativeEvent.layout.height;
        restore();
      }}
      onContentSizeChange={(_, height) => {
        content.current = height;
        restore();
      }}
      onScroll={(e) => {
        if (!pending.current)
          positions.set(page, Math.max(0, e.nativeEvent.contentOffset.y));
      }}
    />
  );
}
