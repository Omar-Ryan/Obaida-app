//HomeScreen
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  FlatList,
  I18nManager,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

// Force RTL
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

// const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ─── Types ────────────────────────────────────────────────────────────────────

type Category =
  | "سفر"
  | "راتب"
  | "إيجار"
  | "عمالة"
  | "سماد"
  | "تقاوي"
  | "كيماوي"
  | "آلات وأدوات";

interface Row {
  id: string;
  date: string;
  description: string;
  quantity: string;
  category: Category;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES: Category[] = [
  "سفر",
  "راتب",
  "إيجار",
  "عمالة",
  "سماد",
  "تقاوي",
  "كيماوي",
  "آلات وأدوات",
];

const STORAGE_KEY = "@table_rows_v1";

const CATEGORY_COLORS: Record<Category, string> = {
  سفر: "#3B82F6",
  راتب: "#10B981",
  إيجار: "#F59E0B",
  عمالة: "#8B5CF6",
  سماد: "#84CC16",
  تقاوي: "#06B6D4",
  كيماوي: "#EF4444",
  "آلات وأدوات": "#F97316",
};

// ─── Utilities ────────────────────────────────────────────────────────────────

const generateId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const formatDate = (date: Date): string => {
  const d = date.getDate().toString().padStart(2, "0");
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
};

const today = (): string => formatDate(new Date());

// ─── DeleteButton Component ───────────────────────────────────────────────────

const DeleteButton: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.8,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start(() => onPress());
  };
  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.7}>
      <Animated.View style={[styles.deleteBtn, { transform: [{ scale }] }]}>
        <Text style={styles.deleteBtnText}>✕</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

// ─── DateCell Component ───────────────────────────────────────────────────────

const DateCell: React.FC<{
  value: string;
  editing: boolean;
  onChange: (val: string) => void;
}> = ({ value, editing, onChange }) => {
  const [show, setShow] = useState(false);

  const parsedDate = (): Date => {
    const parts = value.split("/");
    if (parts.length === 3) {
      return new Date(+parts[2], +parts[1] - 1, +parts[0]);
    }
    return new Date();
  };

  if (!editing)
    return (
      <Text style={[styles.cellText, styles.dateText]} numberOfLines={1}>
        {value}
      </Text>
    );

  return (
    <View style={{ flex: 1 }}>
      <TouchableOpacity
        onPress={() => setShow(true)}
        style={styles.datePickerBtn}
      >
        <Text style={styles.datePickerBtnText}>{value || "اختر"}</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={parsedDate()}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={(_, selected) => {
            setShow(Platform.OS === "ios");
            if (selected) onChange(formatDate(selected));
          }}
        />
      )}
    </View>
  );
};

// ─── TableRow Component ───────────────────────────────────────────────────────

interface TableRowProps {
  row: Row;
  index: number;
  onUpdate: (id: string, field: keyof Row, value: string) => void;
  onDelete: (id: string) => void;
}

const TableRowItem: React.FC<TableRowProps> = React.memo(function TableRowItem({
  row,
  index,
  onUpdate,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 40,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        delay: index * 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const catColor = CATEGORY_COLORS[row.category] ?? "#6B7280";
  const isEven = index % 2 === 0;

  return (
    <Animated.View
      style={[
        styles.tableRow,
        isEven ? styles.rowEven : styles.rowOdd,
        editing && styles.rowEditing,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      {/* Row Number */}
      <View
        style={[styles.cell, isLandscape ? styles.cellNumL : styles.cellNum]}
      >
        <View style={styles.numBadge}>
          <Text style={styles.numBadgeText}>{index + 1}</Text>
        </View>
      </View>

      {/* Date */}
      <View
        style={[styles.cell, isLandscape ? styles.cellDateL : styles.cellDate]}
      >
        <DateCell
          value={row.date}
          editing={editing}
          onChange={(v) => onUpdate(row.id, "date", v)}
        />
      </View>

      {/* Description */}
      <View
        style={[styles.cell, isLandscape ? styles.cellDescL : styles.cellDesc]}
      >
        {editing ? (
          <TextInput
            style={styles.cellInput}
            value={row.description}
            onChangeText={(v) => onUpdate(row.id, "description", v)}
            placeholder="الوصف"
            placeholderTextColor="#9CA3AF"
            textAlign="right"
            multiline={false}
          />
        ) : (
          <Text style={styles.cellText} numberOfLines={2}>
            {row.description || "—"}
          </Text>
        )}
      </View>

      {/* Quantity */}
      <View
        style={[styles.cell, isLandscape ? styles.cellQtyL : styles.cellQty]}
      >
        {editing ? (
          <TextInput
            style={[styles.cellInput, styles.qtyInput]}
            value={row.quantity}
            onChangeText={(v) => {
              if (/^\d*\.?\d*$/.test(v)) onUpdate(row.id, "quantity", v);
            }}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor="#9CA3AF"
            textAlign="center"
          />
        ) : (
          <Text style={[styles.cellText, styles.qtyText]}>
            {row.quantity || "0"}
          </Text>
        )}
      </View>

      {/* Category */}
      <View
        style={[styles.cell, isLandscape ? styles.cellCatL : styles.cellCat]}
      >
        {editing ? (
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={row.category}
              onValueChange={(v) => onUpdate(row.id, "category", v as Category)}
              style={styles.picker}
              dropdownIconColor="#6B7280"
            >
              {CATEGORIES.map((c) => (
                <Picker.Item key={c} label={c} value={c} />
              ))}
            </Picker>
          </View>
        ) : (
          <View style={[styles.catBadge, { backgroundColor: catColor + "22" }]}>
            <Text style={[styles.catBadgeText, { color: catColor }]}>
              {row.category}
            </Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View
        style={[
          styles.cell,
          isLandscape ? styles.cellActionsL : styles.cellActions,
        ]}
      >
        <TouchableOpacity
          onPress={() => setEditing((e) => !e)}
          style={[styles.editBtn, editing && styles.editBtnActive]}
          activeOpacity={0.75}
        >
          <Text
            style={[styles.editBtnText, editing && styles.editBtnTextActive]}
          >
            {editing ? "✓" : "✎"}
          </Text>
        </TouchableOpacity>
        <DeleteButton onPress={() => onDelete(row.id)} />
      </View>
    </Animated.View>
  );
});

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const listRef = useRef<FlatList>(null);
  const addBtnScale = useRef(new Animated.Value(1)).current;

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [selectedCategory, setSelectedCategory] = useState<Category | "ALL">(
    "ALL",
  );

  // Load persisted data
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (json) setRows(JSON.parse(json));
      })
      .finally(() => setLoading(false));
  }, []);

  // Persist on change
  useEffect(() => {
    if (!loading) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rows)).catch(() => {});
    }
  }, [rows, loading]);

  const addRow = useCallback(() => {
    Animated.sequence([
      Animated.timing(addBtnScale, {
        toValue: 0.93,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.timing(addBtnScale, {
        toValue: 1,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start();

    const newRow: Row = {
      id: generateId(),
      date: today(),
      description: "",
      quantity: "",
      category: "سفر",
    };
    setRows((prev) => [...prev, newRow]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const updateRow = useCallback(
    (id: string, field: keyof Row, value: string) => {
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
      );
    },
    [],
  );

  const deleteRow = useCallback((id: string) => {
    Alert.alert(
      "حذف الصف",
      "هل أنت متأكد من حذف هذا الصف؟",
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: () => setRows((prev) => prev.filter((r) => r.id !== id)),
        },
      ],
      { cancelable: true },
    );
  }, []);

  // const totalQuantity = rows.reduce(
  //   (sum, r) => sum + (parseFloat(r.quantity) || 0),
  //   0,
  // );
  const filteredTotal = rows
    .filter(
      (r) => selectedCategory === "ALL" || r.category === selectedCategory,
    )
    .reduce((sum, r) => sum + (parseFloat(r.quantity) || 0), 0);

  const renderItem = useCallback(
    ({ item, index }: { item: Row; index: number }) => (
      <TableRowItem
        row={item}
        index={index}
        onUpdate={updateRow}
        onDelete={deleteRow}
      />
    ),
    [updateRow, deleteRow],
  );

  const keyExtractor = (item: Row) => item.id;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>جارٍ التحميل…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" backgroundColor="#1E3A5F" />
      <View style={styles.container}>
        {/* Header */}
        {isLandscape ? (
          <View style={[styles.header, { paddingBottom: 0 }]}></View>
        ) : (
          <View style={styles.header}>
            <Text style={styles.headerTitle}>سجل البيانات</Text>
            <Text style={styles.headerSub}>{rows.length} </Text>
          </View>
        )}

        {/* Column Headers */}
        <View style={styles.tableHeader}>
          <View
            style={[
              styles.headerCell,
              isLandscape ? styles.cellNumL : styles.cellNum,
            ]}
          >
            <Text style={styles.headerCellText}>#</Text>
          </View>
          <View
            style={[
              styles.headerCell,
              isLandscape ? styles.cellDateL : styles.cellDate,
            ]}
          >
            <Text style={styles.headerCellText}>التاريخ</Text>
          </View>
          <View
            style={[
              styles.headerCell,
              isLandscape ? styles.cellDescL : styles.cellDesc,
            ]}
          >
            <Text style={styles.headerCellText}>الوصف</Text>
          </View>
          <View
            style={[
              styles.headerCell,
              isLandscape ? styles.cellQtyL : styles.cellQty,
            ]}
          >
            <Text style={styles.headerCellText}>المبلغ</Text>
          </View>
          <View
            style={[
              styles.headerCell,
              isLandscape ? styles.cellCatL : styles.cellCat,
            ]}
          >
            <Text style={styles.headerCellText}>الفئة</Text>
          </View>
          <View
            style={[
              styles.headerCell,
              isLandscape ? styles.cellActionsL : styles.cellActions,
            ]}
          >
            <Text style={styles.headerCellText}>إجراء</Text>
          </View>
        </View>

        {/* Rows */}
        {rows.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>لا توجد بيانات بعد</Text>
            <Text style={styles.emptySubText}>
              اضغط على الزر أدناه لإضافة صف جديد
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            style={{ direction: "ltr" }}
          >
            <FlatList
              ref={listRef}
              data={rows}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              removeClippedSubviews={false}
              keyboardShouldPersistTaps="handled"
            />
          </ScrollView>
        )}

        {/* Footer: Total + Add Button */}
        <View style={[isLandscape ? styles.footerL : styles.footer]}>
          {rows.length > 0 && (
            <View style={styles.totalBar}>
              {/* <Text style={styles.totalLabel}>مجموع المبلغ</Text> */}
              <Picker
                selectedValue={selectedCategory}
                onValueChange={(v) => setSelectedCategory(v)}
                // style={{ flex: 1 }}
                style={styles.totalLabel}
              >
                <Picker.Item label="مجموع الكل" value="ALL" />
                {CATEGORIES.map((c) => (
                  <Picker.Item key={c} label={c} value={c} />
                ))}
              </Picker>
              <Text style={styles.totalValue}>
                {filteredTotal % 1 === 0
                  ? filteredTotal.toLocaleString("ar-EG")
                  : filteredTotal.toLocaleString("ar-EG", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
              </Text>
            </View>
          )}
          <Animated.View style={{ transform: [{ scale: addBtnScale }] }}>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={addRow}
              activeOpacity={0.85}
            >
              <Text style={styles.addBtnIcon}>＋</Text>
              <Text style={styles.addBtnText}>إضافة صف جديد</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const COL_NUM = 36;
const COL_DATE = 88;
const COL_DESC = 120;
const COL_QTY = 70;
const COL_CAT = 100;
const COL_ACTIONS = 72;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F0F4F8",
  },
  loadingText: {
    fontSize: 18,
    color: "#1E3A5F",
    fontWeight: "600",
  },

  // ── Header
  header: {
    backgroundColor: "#1E3A5F",
    paddingTop: Platform.OS === "ios" ? 54 : 36,
    paddingBottom: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.5,
    writingDirection: "rtl",
  },
  headerSub: {
    fontSize: 13,
    color: "#93C5FD",
    fontWeight: "500",
  },

  // ── Table Header
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#1E3A5F",
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: "#2563EB",
  },
  headerCell: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  headerCellText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#BAE6FD",
    textAlign: "center",
    writingDirection: "rtl",
  },

  // ── Column Widths
  cellNum: { width: COL_NUM },
  cellDate: { width: COL_DATE },
  cellDesc: { width: COL_DESC },
  cellQty: { width: COL_QTY },
  cellCat: { width: COL_CAT },
  cellActions: { width: COL_ACTIONS },
  // ── Column Widths land
  cellNumL: { width: "10%" },
  cellDateL: { width: "20%", marginVertical: 20 },
  cellDescL: { width: "25%" },
  cellQtyL: { width: "20%" },
  cellCatL: { width: "15%" },
  cellActionsL: { width: "10%" },

  // ── Rows
  listContent: {
    paddingBottom: 8,
  },
  tableRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    minHeight: 52,
  },
  rowEven: {
    backgroundColor: "#FFFFFF",
  },
  rowOdd: {
    backgroundColor: "#F8FAFC",
  },
  rowEditing: {
    backgroundColor: "#EFF6FF",
    borderLeftWidth: 3,
    borderLeftColor: "#2563EB",
    alignItems: "center",
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },

  // ── Row Number Badge
  numBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  numBadgeL: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  numBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1D4ED8",
  },

  // ── Cell Text & Input
  cellText: {
    fontSize: 12,
    color: "#374151",
    textAlign: "center",
    writingDirection: "rtl",
  },
  dateText: {
    fontSize: 11,
    color: "#4B5563",
  },
  qtyText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1D4ED8",
  },
  cellInput: {
    borderWidth: 1.5,
    borderColor: "#93C5FD",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontSize: 12,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
    writingDirection: "rtl",
    width: "100%",
  },
  qtyInput: {
    textAlign: "center",
  },

  // ── Date Picker Button
  datePickerBtn: {
    borderWidth: 1.5,
    borderColor: "#93C5FD",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 5,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
  },
  datePickerBtnText: {
    fontSize: 11,
    color: "#1D4ED8",
    fontWeight: "600",
  },

  // ── Category Badge
  catBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },

  // ── Picker
  pickerWrapper: {
    borderWidth: 1.5,
    borderColor: "#93C5FD",
    borderRadius: 6,
    overflow: "hidden",
    width: COL_CAT - 6,
    backgroundColor: "#FFFFFF",
    height: 36,
    justifyContent: "center",
  },
  picker: {
    width: "100%",
    height: 36,
    color: "#1F2937",
  },

  // ── Action Buttons
  editBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: "#EFF6FF",
    borderWidth: 1.5,
    borderColor: "#BFDBFE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  editBtnActive: {
    backgroundColor: "#2563EB",
    borderColor: "#1D4ED8",
  },
  editBtnText: {
    fontSize: 14,
    color: "#2563EB",
    fontWeight: "700",
  },
  editBtnTextActive: {
    color: "#FFFFFF",
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: "#FEF2F2",
    borderWidth: 1.5,
    borderColor: "#FECACA",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnText: {
    fontSize: 11,
    color: "#EF4444",
    fontWeight: "800",
  },

  // ── Empty State
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 52,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 6,
  },
  emptySubText: {
    fontSize: 13,
    color: "#9CA3AF",
    textAlign: "center",
    paddingHorizontal: 32,
  },

  // ── Footer
  footer: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 28 : 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 6,
  },
  footerL: {
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 20 : 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 6,
    justifyContent: "space-around",
    flexDirection: "row",
    alignItems: "center",
  },
  totalBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    gap: "15",
    minWidth: "50%",
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1D4ED8",
    writingDirection: "rtl",
    flex: 1,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E3A5F",
    letterSpacing: 0.5,
  },
  addBtn: {
    flexDirection: "row-reverse",
    backgroundColor: "#2563EB",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
    gap: 8,
  },
  addBtnIcon: {
    fontSize: 20,
    color: "#FFFFFF",
    fontWeight: "300",
    lineHeight: 22,
    marginLeft: 6,
  },
  addBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.3,
    writingDirection: "rtl",
  },
});
