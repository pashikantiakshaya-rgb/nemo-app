let fn = () => {};
export const onReact = f => { fn = f; return () => { fn = () => {}; }; };
export const react = (mood, msg) => fn({ mood, msg });
