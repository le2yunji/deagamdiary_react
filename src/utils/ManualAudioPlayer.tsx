import { useEffect, useRef, useImperativeHandle, type Ref } from 'react';
import { AudioListener, PositionalAudio, AudioLoader, type Group } from 'three';
import { useThree, type ThreeElements } from '@react-three/fiber';
import type { SceneAudioHandle } from '../sceneControls';

type ManualAudioPlayerProps = {
  ref?: Ref<SceneAudioHandle>;
  url: string;
  volume?: number;
  loop?: boolean;
  refDistance?: number;
  position?: ThreeElements['group']['position'];
};

/** 장면 속 한 지점에서 재생할 소리를 불러오고 외부에서 재생을 제어할 수 있게 한다. */
export default function ManualAudioPlayer({
  ref,
  url,
  volume = 1,
  loop = false,
  refDistance = 5,
  position = [0, 0, 0],
}: ManualAudioPlayerProps) {
  const { camera } = useThree();
  const listener = useRef<AudioListener>(null);
  const audio = useRef<PositionalAudio>(null);
  const audioGroup = useRef<Group>(null);

  useImperativeHandle(ref, () => ({
    play: () => {
      if (audio.current?.buffer && !audio.current.isPlaying) {
        audio.current.play();
      }
    },
    stop: () => {
      if (audio.current?.isPlaying) {
        audio.current.stop();
      }
    },
    isPlaying: () => audio.current?.isPlaying ?? false
  }));

  useEffect(() => {
    const currentListener = new AudioListener();
    listener.current = currentListener;
    return () => currentListener.getInput().disconnect();
  }, []);

  useEffect(() => {
    const currentListener = listener.current;
    if (!currentListener) return;

    camera.add(currentListener);
    return () => {
      camera.remove(currentListener);
    };
  }, [camera]);

  useEffect(() => {
    const group = audioGroup.current;
    const currentListener = listener.current;
    if (!group || !currentListener) return;

    const sound = new PositionalAudio(currentListener);
    audio.current = sound;
    group.add(sound);
    let active = true;

    new AudioLoader().load(
      url,
      (buffer) => {
        if (active) sound.setBuffer(buffer);
      },
      undefined,
      (err) => {
        if (active) console.warn('Audio load failed:', err);
      }
    );

    return () => {
      active = false;
      audio.current = null;
      if (sound.isPlaying) sound.stop();
      sound.disconnect();
      sound.gain.disconnect();
      group.remove(sound);
    };
  }, [url]);

  useEffect(() => {
    const sound = audio.current;
    if (!sound) return;

    sound.setRefDistance(refDistance);
    sound.setLoop(loop);
    sound.setVolume(volume);
  }, [url, loop, refDistance, volume]);

  return <group ref={audioGroup} position={position} />;
}
