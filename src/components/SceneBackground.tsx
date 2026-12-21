import bgUrl from '../../assets/bg.jpg';

export function SceneBackground() {
  return (
    <div className="scene" aria-hidden="true">
      <img
        className="scene__image"
        src={bgUrl}
        alt=""
        decoding="async"
        fetchPriority="high"
        draggable={false}
      />
      <span className="scene__glow scene__glow--one" />
      <span className="scene__glow scene__glow--two" />
      <span className="scene__vignette" />
      <span className="scene__noise" />
    </div>
  );
}
