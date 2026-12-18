import { Popover } from "@base-ui/react/popover";
import {
  CalendarIcon,
  ChevronDownIcon,
  LayerThreeIcon,
} from "@pikaicons/core-free";
import { PikaIcon } from "@pikaicons/react";
import { useState } from "react";

export function ServicePicker({
  services,
  value,
  onChange,
}: {
  services: string[];
  value: string;
  onChange: (service: string) => void;
}) {
  const [query, setQuery] = useState("");
  const matches = ["", ...services].filter((name) =>
    (name || "All services").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Popover.Root onOpenChange={() => setQuery("")}>
      <Popover.Trigger className="filter-trigger">
        <PikaIcon icon={LayerThreeIcon} size={16} />
        {value || "All services"}
        <PikaIcon icon={ChevronDownIcon} size={16} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="filter-position"
          sideOffset={6}
          align="start"
        >
          <Popover.Popup className="filter-menu" aria-label="Service">
            <input
              type="search"
              placeholder="Search services"
              aria-label="Search services"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {matches.map((name) => (
              <Popover.Close
                key={name}
                className="filter-option"
                aria-pressed={value === name}
                onClick={() => onChange(name)}
              >
                {name || "All services"}
              </Popover.Close>
            ))}
            {!matches.length && <p aria-live="polite">No matching services</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function shortDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function DatePicker({
  start,
  end,
  min,
  max,
  onApply,
}: {
  start: string;
  end: string;
  min: string;
  max: string;
  onApply: (start: string, end: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="filter-trigger">
        <PikaIcon icon={CalendarIcon} size={16} />
        {start === end
          ? shortDate(end)
          : `${shortDate(start)} – ${shortDate(end)}`}
        <PikaIcon icon={ChevronDownIcon} size={16} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="filter-position"
          sideOffset={6}
          align="end"
        >
          <Popover.Popup
            className="filter-menu dates"
            aria-label="Report dates"
          >
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const { from, to } = event.currentTarget;
                from.setCustomValidity(
                  from.value > to.value
                    ? "Start must be on or before the report date."
                    : "",
                );
                if (!from.reportValidity()) return;
                onApply(from.value, to.value);
                setOpen(false);
              }}
              onInput={(event) =>
                event.currentTarget.from.setCustomValidity("")
              }
            >
              <label>
                Trend start
                <input
                  type="date"
                  name="from"
                  min={min}
                  max={max}
                  defaultValue={start}
                  required
                />
              </label>
              <label>
                Report date
                <input
                  type="date"
                  name="to"
                  min={min}
                  max={max}
                  defaultValue={end}
                  required
                />
              </label>
              <button type="submit">Apply dates</button>
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
