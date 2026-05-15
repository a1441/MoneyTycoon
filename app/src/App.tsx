import { Route, Switch, Redirect, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Shell } from "@/components/Shell";
import { ScreenStub } from "@/screens/ScreenStub";
import FactoryScreen from "@/screens/FactoryScreen";
import ShopScreen from "@/screens/ShopScreen";
import InventoryScreen from "@/screens/InventoryScreen";
import UpgradesScreen from "@/screens/UpgradesScreen";
import MissionsScreen from "@/screens/MissionsScreen";

function Router() {
  const [location] = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="h-full"
      >
        <Switch location={location}>
          <Route path="/">
            <Redirect to="/factory" replace />
          </Route>
          <Route path="/factory" component={FactoryScreen} />
          <Route path="/shop" component={ShopScreen} />
          <Route path="/inventory" component={InventoryScreen} />
          <Route path="/upgrades" component={UpgradesScreen} />
          <Route path="/missions" component={MissionsScreen} />
          <Route>
            <ScreenStub name="Not Found" />
          </Route>
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Shell>
        <Router />
      </Shell>
    </ErrorBoundary>
  );
}
