import { SudokuFactCard } from "@/components/SudokuFactCard";
import { SudokuGame } from "@/components/SudokuGame";

export default function Home() {
  return (
    <main className="min-h-dvh">
      <SudokuFactCard />
      <SudokuGame />
    </main>
  );
}
