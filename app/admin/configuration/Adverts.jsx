"use client";

import { useState } from "react";
import AdvertDrawer from "./AdvertDrawer";
import TrustedAdvert from "./storeinfo/TrustedAdvert";
import ShopAdvert from "./storeinfo/ShopAdvert";




export default function Adverts() {
    const [openDrawer, setOpenDrawer] = useState(null);

  return (
    <div className="space-y-5">

        <AdvertDrawer title="Trusted Advert"
            open={openDrawer === "Trusted Advert"}
            onToggle={() => 
                setOpenDrawer(openDrawer === "Trusted Advert" ? null : "Trusted Advert")
            }>
            <TrustedAdvert/>
        </AdvertDrawer>

        <AdvertDrawer title="Shop Advert"
            open={openDrawer === "Shop Advert"}
            onToggle={() =>
                setOpenDrawer(openDrawer === "Shop Advert" ? null : "Shop Advert")
            }>
            <ShopAdvert/>
        </AdvertDrawer>  

    </div>
  );
}
