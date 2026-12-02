import "./App.css";

import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "./components/Layout/Layout";
import Home from "./pages/Home/Home";
import EnergyMix from "./pages/EnergyMix/EnergyMix";
import Reservation from "./pages/Reservation/Reservation";
import BestChargingTime from "./pages/BestChargingTime/BestChargingTime";
import Login from "./pages/Login/Login";
import NotFound from "./pages/NotFound/NotFound";

const router = createBrowserRouter([
  {
    Component: Layout,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "/energy-mix",
        element: <EnergyMix />,
      },
      {
        path: "/best-charging-time",
        element: <BestChargingTime />,
      },
      {
        path: "/reservation",
        element: <Reservation />,
      },
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);

function App() {
  return (
    <>
      <RouterProvider router={router} />
    </>
  );
}

export default App;
