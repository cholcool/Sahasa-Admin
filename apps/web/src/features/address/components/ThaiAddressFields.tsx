import { Select, SimpleGrid, Stack, Textarea } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import {
  loadThaiAddress,
  optionsFor,
  pickPart,
  type AddressField,
  type ThaiAddressValue,
} from '@/features/address/thai-address';

interface ThaiAddressFieldsProps {
  label: string;
  value: ThaiAddressValue;
  onChange: (value: ThaiAddressValue) => void;
  required?: boolean;
  /** Shown under the house/road field, e.g. "ถ้าว่างใช้ที่อยู่จัดส่ง" */
  description?: string;
}

const SELECTS: { field: AddressField; label: string; placeholder: string }[] = [
  { field: 'subdistrict', label: 'ตำบล / แขวง', placeholder: 'พิมพ์หรือเลือกตำบล' },
  { field: 'district', label: 'อำเภอ / เขต', placeholder: 'พิมพ์หรือเลือกอำเภอ' },
  { field: 'province', label: 'จังหวัด', placeholder: 'พิมพ์หรือเลือกจังหวัด' },
  { field: 'postcode', label: 'รหัสไปรษณีย์', placeholder: 'พิมพ์รหัส 5 หลัก' },
];

/**
 * Thai address input: free text for the house/road part, and searchable dropdowns for
 * sub-district, district, province and postcode that narrow and fill each other.
 */
export function ThaiAddressFields({
  label,
  value,
  onChange,
  required,
  description,
}: ThaiAddressFieldsProps) {
  const address = useQuery({
    queryKey: ['thai-address'],
    queryFn: loadThaiAddress,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const entries = address.data ?? [];

  return (
    <Stack gap="xs">
      <Textarea
        label={label}
        withAsterisk={required}
        description={description}
        autosize
        minRows={1}
        maxRows={3}
        placeholder="บ้านเลขที่ หมู่ อาคาร ซอย ถนน"
        value={value.line}
        onChange={(e) => onChange({ ...value, line: e.currentTarget.value })}
      />
      <SimpleGrid cols={2} spacing="sm" verticalSpacing="xs">
        {SELECTS.map(({ field, label: fieldLabel, placeholder }) => (
          <Select
            key={field}
            label={fieldLabel}
            withAsterisk={required}
            searchable
            clearable
            limit={50}
            disabled={!address.data}
            placeholder={address.isPending ? 'กำลังโหลด...' : placeholder}
            nothingFoundMessage="ไม่พบข้อมูล"
            error={address.isError ? 'โหลดข้อมูลที่อยู่ไม่สำเร็จ' : undefined}
            inputMode={field === 'postcode' ? 'numeric' : undefined}
            data={address.data ? optionsFor(entries, value.parts, field) : []}
            value={value.parts[field] || null}
            onChange={(v) =>
              onChange({ ...value, parts: pickPart(entries, value.parts, field, v ?? '') })
            }
          />
        ))}
      </SimpleGrid>
    </Stack>
  );
}
