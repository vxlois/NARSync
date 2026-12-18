import { CalendarDays, CalendarX2, ChevronDown, Search, X } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import RecordCard from '../components/RecordCard'
import AppText from '../components/ui/AppText'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Screen from '../components/ui/Screen'
import Sheet from '../components/ui/Sheet'
import Skeleton from '../components/ui/Skeleton'
import { useApp } from '../contexts/AppContext'
import { useTheme } from '../contexts/ThemeContext'
import { round, useResponsive } from '../theme/responsive'
import { fontForWeight } from '../theme/tokens'
import { matchesStatusFilter, statusMeta } from '../utils/attendance'
import {
  dateKey,
  formatDateLong,
  formatMonthDay,
  formatMonthLabel,
  parseDateKey,
  philippinesDateKey,
} from '../utils/format'

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'present', label: 'Present' },
  { id: 'late', label: 'Late' },
  { id: 'incomplete', label: 'Incomplete' },
  { id: 'absent', label: 'Absent' },
]

function SkeletonRecord() {
  const { tokens } = useTheme()
  return (
    <View style={[styles.skeletonCard, { borderColor: tokens.border }]}>
      <Skeleton style={{ width: 45, height: 53, borderRadius: 12 }} />
      <View style={styles.skeletonBody}>
        <Skeleton style={{ height: 9, width: '38%', borderRadius: 6 }} />
        <Skeleton style={{ height: 13, width: '72%', borderRadius: 6 }} />
        <Skeleton style={{ height: 9, width: '55%', borderRadius: 6 }} />
      </View>
    </View>
  )
}

function startOfWeek(date) {
  const start = new Date(date)
  const offset = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - offset)
  start.setHours(0, 0, 0, 0)
  return start
}

function formatWeekLabel(weekStartKey, currentWeekStart) {
  const weekStart = parseDateKey(weekStartKey)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)
  const difference = Math.round(
    (currentWeekStart.getTime() - weekStart.getTime()) / (24 * 60 * 60 * 1000),
  )

  if (difference === 0) return 'This week'
  if (difference === 7) return 'Last week'
  return `${formatMonthDay(weekStart)} – ${formatMonthDay(weekEnd)}`
}

function groupRecordsByWeek(records) {
  const currentWeekStart = startOfWeek(parseDateKey(philippinesDateKey()))
  const groups = new Map()
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date))

  sorted.forEach((record) => {
    const weekStartKey = dateKey(startOfWeek(parseDateKey(record.date)))
    if (!groups.has(weekStartKey)) {
      groups.set(weekStartKey, {
        key: weekStartKey,
        label: formatWeekLabel(weekStartKey, currentWeekStart),
        records: [],
      })
    }
    groups.get(weekStartKey).records.push(record)
  })

  return [...groups.values()]
}

export default function HistoryPage() {
  const { tokens } = useTheme()
  const { scale, isCompact } = useResponsive()
  const { records } = useApp()
  const currentMonth = philippinesDateKey().slice(0, 7)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [monthFilter, setMonthFilter] = useState(currentMonth)
  const [monthOpen, setMonthOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 650)
    return () => clearTimeout(timer)
  }, [])

  const monthOptions = useMemo(() => {
    const months = new Set(
      records.map((record) => record.date?.slice(0, 7)).filter(Boolean),
    )
    months.add(currentMonth)
    return [...months].sort((a, b) => b.localeCompare(a))
  }, [records, currentMonth])

  const monthRecords = useMemo(
    () => records.filter((record) => record.date?.slice(0, 7) === monthFilter),
    [monthFilter, records],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return monthRecords.filter((record) => {
      if (!matchesStatusFilter(record, statusFilter)) return false
      if (!needle) return true
      const searchable = [
        record.duty?.facility,
        record.duty?.clinicalArea,
        record.duty?.group,
        formatDateLong(record.date),
        statusMeta(record).label,
        record.note,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return searchable.includes(needle)
    })
  }, [monthRecords, query, statusFilter])

  const weekGroups = useMemo(() => groupRecordsByWeek(filtered), [filtered])

  const hasFilters = Boolean(
    query || statusFilter !== 'all' || monthFilter !== currentMonth,
  )

  const resetFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setMonthFilter(currentMonth)
  }

  return (
    <Screen>
      <View style={styles.header}>
        <AppText style={[styles.headerTitle, { color: tokens.ink }]}>
          Attendance history
        </AppText>
      </View>

      <View style={styles.tools}>
        <View style={styles.toolsRow}>
          <View
            style={[
              styles.search,
              { borderColor: tokens.border, backgroundColor: tokens.surface },
            ]}
          >
            <Search size={17} color={tokens.mutedSoft} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search hospital"
              placeholderTextColor={tokens.placeholder}
              accessibilityLabel="Search hospital"
              style={[
                styles.searchInput,
                {
                  color: tokens.ink,
                  fontFamily: fontForWeight(400),
                  fontSize: round(13.2 * scale),
                },
              ]}
              maxFontSizeMultiplier={1.4}
            />
            {query ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setQuery('')}
                style={styles.searchClear}
              >
                <X size={15} color={tokens.mutedSoft} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filter by month"
            onPress={() => setMonthOpen(true)}
            style={[
              styles.monthPicker,
              {
                borderColor: tokens.border,
                backgroundColor: tokens.surface,
                maxWidth: isCompact ? 124 : 150,
              },
            ]}
          >
            <CalendarDays size={18} color={tokens.mutedSoft} />
            <AppText style={[styles.monthValue, { color: tokens.ink }]} numberOfLines={1}>
              {formatMonthLabel(monthFilter)}
            </AppText>
            <ChevronDown size={16} color={tokens.mutedSoft} />
          </Pressable>
        </View>

        <View style={styles.chips} accessibilityLabel="Filter attendance by status">
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.id
            return (
              <Pressable
                key={filter.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setStatusFilter(filter.id)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    borderColor: active ? tokens.violet900 : tokens.border,
                    backgroundColor: active ? tokens.violet900 : tokens.surface,
                  },
                  pressed && !active && { backgroundColor: tokens.surfaceMuted },
                ]}
              >
                <AppText
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : tokens.muted },
                  ]}
                >
                  {filter.label}
                </AppText>
              </Pressable>
            )
          })}
        </View>
      </View>

      {loading ? (
        <View accessibilityLabel="Loading attendance records" style={styles.records}>
          <SkeletonRecord />
          <SkeletonRecord />
          <SkeletonRecord />
        </View>
      ) : weekGroups.length > 0 ? (
        <View style={styles.groups}>
          {weekGroups.map((group) => (
            <View key={group.key} style={styles.group}>
              <AppText style={[styles.groupTitle, { color: tokens.muted }]}>
                {group.label.toUpperCase()}
              </AppText>
              <View style={styles.records}>
                {group.records.map((record) => (
                  <RecordCard key={record.id} record={record} />
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          icon={CalendarX2}
          title="No attendance records found"
          description={
            records.length === 0
              ? 'Your submitted attendance will appear here.'
              : 'No records match the selected month, status, or search. Try clearing your filters.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onPress={resetFilters}>
                Reset filters
              </Button>
            ) : null
          }
        />
      )}

      <Sheet
        open={monthOpen}
        onClose={() => setMonthOpen(false)}
        title="Filter by month"
        icon={CalendarDays}
        tone="violet"
      >
        <View style={styles.monthList}>
          {monthOptions.map((month) => {
            const active = month === monthFilter
            return (
              <Pressable
                key={month}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setMonthFilter(month)
                  setMonthOpen(false)
                }}
                style={({ pressed }) => [
                  styles.monthOption,
                  { borderColor: tokens.border },
                  active && { backgroundColor: tokens.violet050 },
                  pressed && !active && { backgroundColor: tokens.surfaceMuted },
                ]}
              >
                <AppText
                  style={[
                    styles.monthOptionText,
                    { color: active ? tokens.violetInk : tokens.ink },
                    active && { fontWeight: '700' },
                  ]}
                >
                  {formatMonthLabel(month)}
                </AppText>
              </Pressable>
            )
          })}
        </View>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 4,
  },
  headerTitle: {
    fontSize: 21.3,
    fontWeight: '700',
    letterSpacing: -0.85,
  },
  tools: {
    gap: 10,
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 14,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    paddingVertical: 0,
  },
  searchClear: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
    borderRadius: 8,
  },
  monthPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 48,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: 14,
  },
  monthValue: {
    flexShrink: 1,
    fontSize: 11.7,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 11.1,
    fontWeight: '600',
  },
  groups: {
    gap: 18,
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 9.9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  records: {
    gap: 9,
  },
  skeletonCard: {
    flexDirection: 'row',
    gap: 11,
    padding: 12,
    borderWidth: 1,
    borderRadius: 16,
  },
  skeletonBody: {
    flex: 1,
    gap: 7,
    paddingTop: 3,
  },
  monthList: {
    gap: 6,
  },
  monthOption: {
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 12,
  },
  monthOptionText: {
    fontSize: 13.2,
    fontWeight: '600',
  },
})
