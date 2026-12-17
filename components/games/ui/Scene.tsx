/**
 * The paper study world behind every game: sky, a far ridge of hills, the table surface
 * the pieces rest on (with a lit top edge), and low near hills at the bottom corners.
 * Code-drawn, colors from the scene tokens only.
 */
export default function Scene() {
  return (
    <div className="qg-scene" aria-hidden="true">
      <div className="qg-scene__lamp" />
      <svg className="qg-scene__far" viewBox="0 0 390 160" preserveAspectRatio="none">
        <path d="M0 64 C 50 38, 104 44, 150 60 C 206 34, 282 28, 390 52 L390 160 L0 160 Z" fill="var(--scene-far)" />
        <path d="M0 104 C 70 84, 132 94, 196 102 C 262 88, 330 90, 390 98 L390 160 L0 160 Z" fill="var(--scene-mid)" />
        <path d="M0 104 C 70 84, 132 94, 196 102 C 262 88, 330 90, 390 98" fill="none" stroke="var(--scene-ridge)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="qg-scene__table" />
      <svg className="qg-scene__near" viewBox="0 0 390 120" preserveAspectRatio="none">
        <path d="M0 40 C 44 22, 92 34, 124 120 L0 120 Z" fill="var(--scene-near)" />
        <path d="M390 30 C 346 18, 296 40, 266 120 L390 120 Z" fill="var(--scene-near)" />
      </svg>
    </div>
  );
}
