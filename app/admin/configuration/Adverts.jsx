"use client";

import { useState } from "react";
import AdvertDrawer from "./AdvertDrawer";
import TrustedAdvert from "./storeinfo/TrustedAdvert";
import ShopAdvert from "./storeinfo/ShopAdvert";
import { useAdminAuth } from "../context/AdminAuthContext";

export default function Adverts() {
  const { can, canAny } = useAdminAuth();
  const canViewTrusted = canAny([
    ["trusted_adverts", "view"],
    ["configuration", "view"],
  ]);
  const canViewShop = can("configuration", "view");
  const [openDrawer, setOpenDrawer] = useState(null);

  return (
    <div className="space-y-5">
      {canViewTrusted && (
        <AdvertDrawer
          title="Trusted Advert"
          open={openDrawer === "Trusted Advert"}
          onToggle={() =>
            setOpenDrawer(
              openDrawer === "Trusted Advert" ? null : "Trusted Advert"
            )
          }
        >
          <TrustedAdvert />
        </AdvertDrawer>
      )}

      {canViewShop && (
        <AdvertDrawer
          title="Shop Advert"
          open={openDrawer === "Shop Advert"}
          onToggle={() =>
            setOpenDrawer(openDrawer === "Shop Advert" ? null : "Shop Advert")
          }
        >
          <ShopAdvert />
        </AdvertDrawer>
      )}
    </div>
  );
}
