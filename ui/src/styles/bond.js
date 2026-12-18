export const bondStyles = `
.kandev-kandy-bond {
  position: relative;
  flex: none;
  font-size: 10px;
  line-height: 1.4;
}
.kandev-kandy-bond summary {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 24px;
  margin: -5px 0;
  list-style: none;
  cursor: pointer;
  border-radius: 4px;
}
.kandev-kandy-bond summary::-webkit-details-marker { display: none; }
.kandev-kandy-bond summary:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.kandev-kandy-bond .kb-water { color: #0ea5e9; }
.kandev-kandy-bond .kb-down { color: #f43f5e; }
.kandev-kandy-bond .kb-rules {
  position: absolute;
  z-index: 7;
  bottom: 100%;
  right: 0;
  display: grid;
  gap: 2px;
  padding: 8px 10px;
  width: max-content;
  max-width: 220px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--popover);
  color: var(--popover-foreground);
  box-shadow: 0 4px 16px #0002;
  text-align: left;
  white-space: normal;
}
.kandev-kandy-bond .kb-rules strong { text-transform: capitalize; }
`;
