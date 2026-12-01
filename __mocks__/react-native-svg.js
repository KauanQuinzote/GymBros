// Mock global do react-native-svg para o Jest: cada elemento vira a tag SVG equivalente,
// repassando os atributos de desenho (d, x, y, width...). testID vira data-testid.
const React = require('react');
const make = (tag) => {
  const C = ({ children, testID, ...props }) =>
    React.createElement(tag, { ...props, 'data-testid': testID }, children);
  C.displayName = tag;
  return C;
};
const Svg = make('svg');
module.exports = new Proxy(
  { __esModule: true, default: Svg, Svg },
  {
    get: (target, prop) => {
      if (prop in target) return target[prop];
      if (typeof prop !== 'string') return undefined;
      return make(prop.charAt(0).toLowerCase() + prop.slice(1));
    },
  }
);
