import { useEffect, useState, type ReactNode } from "react";
import { Dialog } from "@yami/design-system/components/Dialog";
import { products } from "./Original";

// Keep navigation outside the frozen input so both layouts use the same destinations.
export function LocalVariantPreview({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState(() => ({ hash: location.hash, canGoBack: false }));
  useEffect(() => {
    function sync(event: HashChangeEvent) {
      setRoute({ hash: location.hash, canGoBack: !new URL(event.oldURL).hash });
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const product = products.find(item => item.href === route.hash);
  const help = route.hash === "#help";
  function close() {
    if (route.canGoBack) {
      history.back();
    } else {
      // A direct link has no previous list entry in this preview.
      history.replaceState(history.state, "", location.pathname + location.search);
      setRoute({ hash: "", canGoBack: false });
    }
  }

  return <>
    {children}
    <Dialog open={help || !!product} title={help ? "Help" : String(product?.title ?? "")}
      closeLabel="Close" onClose={close}>
      {help ? <p>Select a product to see its price. Use the add button to add it to your cart.</p>
        : <p>{product?.priceCurrent}</p>}
    </Dialog>
  </>;
}
