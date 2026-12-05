type ScenePromptProps = {
  src: string;
  alt: string;
  visible: boolean;
};

/** 화면이 열릴 때 이미지를 요청하고 씬이 보낸 표시 상태에 맞춰 자막을 보여 준다. */
export default function ScenePrompt({ src, alt, visible }: ScenePromptProps) {
  return (
    <div className="script" style={{ display: visible ? "block" : "none" }}>
      <img src={src} alt={alt} />
    </div>
  );
}
