import { Select } from "@base-ui/react/select";
import { CheckTickCircleIcon, ChevronDownIcon } from "@pikaicons/core-free";
import { PikaIcon } from "@pikaicons/react";

export function Dropdown({
  label,
  value,
  items,
  onChange,
  children,
}: {
  label: string;
  value: string;
  items: { label: string; value: string }[];
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Select.Root
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <Select.Trigger aria-label={label} className="filter-trigger">
        {children}
        <Select.Value />
        <Select.Icon>
          <PikaIcon icon={ChevronDownIcon} size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="end"
          sideOffset={6}
          alignItemWithTrigger={false}
          className="filter-position"
        >
          <Select.Popup className="filter-menu">
            <Select.List>
              {items.map((item) => (
                <Select.Item
                  className="filter-option"
                  key={item.value}
                  value={item.value}
                >
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <PikaIcon icon={CheckTickCircleIcon} size={16} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
