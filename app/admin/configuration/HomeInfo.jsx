"use client";

import { useState } from "react";
import AdvertDrawer from "./AdvertDrawer";
import OrderInfo from "./storeinfo/OrderInfo";
import ChooseInfo from "./storeinfo/ChooseInfo";
import DistanceInfo from "./storeinfo/DistanceInfo";



export default function HomeInfo() {
    const [openDrawer, setOpenDrawer] = useState(null);

  return (
    <div className="space-y-5">

        <AdvertDrawer title="Order Info"
            open={openDrawer === "OrderInfo"}
            onToggle={() => 
                setOpenDrawer(openDrawer === "OrderInfo" ? null : "OrderInfo")
            }>
            <OrderInfo/>
        </AdvertDrawer>

        <AdvertDrawer title="Choose Info"
            open={openDrawer === "Choose Info"}
            onToggle={() =>
                setOpenDrawer(openDrawer === "Choose Info" ? null : "Choose Info")
            }>
            <ChooseInfo/>
        </AdvertDrawer>  

        <AdvertDrawer title="Distance Info"
            open={openDrawer === "Distance Info"}
            onToggle={() =>
                setOpenDrawer(openDrawer === "Distance Info" ? null : "Distance Info")
            }>
            <DistanceInfo/>
        </AdvertDrawer>  

    </div>
  );
}
