import type { Ref } from "react";
import type { ThreeElements } from "@react-three/fiber";
import type { AnimationAction, AnimationMixer, Group } from "three";

export type AnimatedSceneModel = {
  ref: Group;
  mixer: AnimationMixer;
  actions: Partial<Record<string, AnimationAction | null>>;
};

export type SceneModelProps = Omit<ThreeElements["group"], "ref"> & {
  ref?: Ref<Group>;
  onLoaded?: (model: AnimatedSceneModel) => void;
};
