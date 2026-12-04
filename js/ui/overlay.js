// Pile des calques ouverts (modales, menus, zen) : Échap ferme toujours le plus récent.

const stack = [];

export function pushOverlay(close) {
  stack.push(close);
  return () => {
    const index = stack.indexOf(close);
    if (index !== -1) stack.splice(index, 1);
  };
}

export function closeTopOverlay() {
  const close = stack.at(-1);
  if (!close) return false;
  close();
  return true;
}

export function hasOverlay() {
  return stack.length > 0;
}
