import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { SLIDES } from "./slides";
import { Deck } from "./deck/Deck";
import { Presenter } from "./deck/Presenter";
import { Print } from "./deck/Print";

const q = new URLSearchParams(location.search);
const view = q.has("presenter") ? <Presenter slides={SLIDES} /> : q.has("print") ? <Print slides={SLIDES} /> : <Deck slides={SLIDES} />;

createRoot(document.getElementById("root")!).render(<StrictMode>{view}</StrictMode>);
