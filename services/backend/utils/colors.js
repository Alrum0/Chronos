export const colors = [
  "#c05476",
  "#e3683e",
  "#d8be5e",
  "#489160",
  "#6e72c3",
  "#a75aba",
  "#d85675",
  "#dd7835",
  "#bcc256",
  "#429a8e",
  "#828bc2",
  "#957367",
  "#da5234",
  "#e0963c",
  "#85ad59",
  "#4b99d2",
  "#ae9cce",
  "#7c7c7c",
  "#d6837a",
  "#e7bb51",
  "#55b080",
  "#668be1",
  "#a479b1",
  "#a5998c",
];

export const getRandomColor = () => {
  return colors[Math.floor(Math.random() * colors.length)];
};
