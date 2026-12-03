import { createElement, lazy } from "react";

/**
 * React.lazy, plus `Component.preload()`. A component whose code has
 * already been preloaded renders at once instead of suspending, so a
 * prerendered page can be replaced by the live one without first flashing
 * the loading spinner.
 */
export default function lazyWithPreload(factory) {
  let Loaded = null;
  let promise = null;
  const load = () => {
    if (!promise)
      promise = factory().then((module) => {
        Loaded = module.default;
        return module;
      });
    return promise;
  };
  const Lazy = lazy(load);
  const Component = (props) => createElement(Loaded || Lazy, props);
  Component.preload = load;
  return Component;
}
