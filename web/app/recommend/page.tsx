import { RecommendForm } from "./form";

export const metadata = { title: "Recommend a maker" };

export default function Recommend() {
  return (
    <main className="page">
      <h1 className="h1" style={{ fontSize: 24 }}>Recommend a maker</h1>
      <p className="small muted">Love a maker who isn&apos;t on Asili? Tell us and we&apos;ll invite them. Joining is their choice.</p>
      <RecommendForm />
    </main>
  );
}
