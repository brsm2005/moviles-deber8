import { Image } from 'expo-image';
import {
  AlertCircle,
  Boxes,
  DollarSign,
  FileText,
  Image as ImageIcon,
  Package,
  Tag,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Product } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import type { ProductFormValues } from '@/presentation/hooks';
import {
  colors,
  radii,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerErrorHaptic,
  triggerSelectionHaptic,
} from '@/presentation/utils/haptics';
import { isValidImageUrl, PRODUCT_CATEGORIES } from '@/shared';

import { CustomButton } from './CustomButton';
import { CustomInput } from './CustomInput';

interface ProductFormModalProps {
  visible: boolean;
  editingProduct: Product | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => Promise<void>;
}

export function ProductFormModal({
  visible,
  editingProduct,
  submitting,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {visible ? (
        <ProductFormContent
          key={editingProduct?.id ?? 'new-product'}
          editingProduct={editingProduct}
          submitting={submitting}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}

interface ProductFormContentProps {
  editingProduct: Product | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => Promise<void>;
}

function ProductFormContent({
  editingProduct,
  submitting,
  onClose,
  onSubmit,
}: ProductFormContentProps) {
  const insets = useSafeAreaInsets();
  const isEditing = Boolean(editingProduct);

  const [name, setName] = useState(editingProduct?.name ?? '');
  const [description, setDescription] = useState(
    editingProduct?.description ?? ''
  );
  const [priceText, setPriceText] = useState(
    editingProduct ? String(editingProduct.price) : ''
  );
  const [stockText, setStockText] = useState(
    editingProduct ? String(editingProduct.stock) : '1'
  );
  const [category, setCategory] = useState<string>(
    editingProduct?.category ?? PRODUCT_CATEGORIES[0]
  );
  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl ?? '');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [isActive, setIsActive] = useState(editingProduct?.isActive ?? true);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSave = async () => {
    setFormError(null);

    const parsedPrice = Number(priceText.replace(',', '.').trim());
    const parsedStock = Number.parseInt(stockText.trim(), 10);

    if (name.trim().length < 2) {
      triggerErrorHaptic();
      setFormError('Ingresa un nombre válido (mínimo 2 caracteres).');
      return;
    }

    if (description.trim().length < 5) {
      triggerErrorHaptic();
      setFormError('Ingresa una descripción de al menos 5 caracteres.');
      return;
    }

    if (
      priceText.trim().length === 0 ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0
    ) {
      triggerErrorHaptic();
      setFormError('Ingresa un precio numérico válido mayor o igual a 0.');
      return;
    }

    if (
      stockText.trim().length === 0 ||
      Number.isNaN(parsedStock) ||
      parsedStock < 0
    ) {
      triggerErrorHaptic();
      setFormError('Ingresa un stock entero mayor o igual a 0.');
      return;
    }

    const trimmedUrl = imageUrl.trim();
    if (trimmedUrl.length > 0 && !isValidImageUrl(trimmedUrl)) {
      triggerErrorHaptic();
      setFormError('La URL de imagen debe iniciar con http:// o https://.');
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        price: parsedPrice,
        currency: editingProduct?.currency ?? 'USD',
        category: category.trim() || 'General',
        imageUrl: trimmedUrl.length > 0 ? trimmedUrl : null,
        stock: parsedStock,
        isActive,
      });
      onClose();
    } catch (err) {
      triggerErrorHaptic();
      const message =
        err instanceof DomainError
          ? err.message
          : 'No se pudo guardar el producto. Inténtalo nuevamente.';
      setFormError(message);
    }
  };

  const hasPreview = isValidImageUrl(imageUrl) && !previewFailed;

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, spacing.md) },
        ]}
      >
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>
            {isEditing ? 'Editar artículo' : 'Publicar artículo'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isEditing
              ? 'Actualiza los detalles que verán tus clientes al consultar.'
              : 'Agrega una pieza a tu vitrina para recibir consultas en vivo.'}
          </Text>
        </View>

        <Pressable
          onPress={onClose}
          hitSlop={10}
          style={({ pressed }) => [
            styles.closeBtn,
            pressed ? styles.closeBtnPressed : undefined,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Cerrar formulario"
        >
          <X size={20} color={colors.inkPrimary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {/* Image Preview */}
        <View style={styles.previewBox}>
          {hasPreview ? (
            <Image
              source={{ uri: imageUrl.trim() }}
              style={styles.previewImage}
              contentFit="cover"
              transition={200}
              onError={() => setPreviewFailed(true)}
            />
          ) : (
            <View style={styles.previewPlaceholder}>
              <Package size={30} color={colors.inkMuted} strokeWidth={1.6} />
              <Text style={styles.previewHint}>
                {previewFailed
                  ? 'No se pudo cargar la imagen desde esa URL'
                  : 'Vista previa fotográfica del producto'}
              </Text>
            </View>
          )}
        </View>

        {formError ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={18} color={colors.danger} />
            <Text selectable style={styles.errorText}>
              {formError}
            </Text>
          </View>
        ) : null}

        <CustomInput
          label="Nombre del artículo"
          placeholder="Ej. Lámpara de Mesa en Cerámica Cruda"
          value={name}
          onChangeText={(val) => {
            if (formError) setFormError(null);
            setName(val);
          }}
          leftIcon={<Package size={18} color={colors.inkMuted} />}
        />

        <CustomInput
          label="Descripción editorial"
          placeholder="Materiales, dimensiones, disponibilidad de entrega o personalización..."
          value={description}
          onChangeText={(val) => {
            if (formError) setFormError(null);
            setDescription(val);
          }}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={styles.multilineInput}
          leftIcon={<FileText size={18} color={colors.inkMuted} />}
        />

        <View style={styles.rowTwoCols}>
          <View style={styles.col}>
            <CustomInput
              label="Precio (USD)"
              placeholder="0.00"
              keyboardType="decimal-pad"
              value={priceText}
              onChangeText={(val) => {
                if (formError) setFormError(null);
                setPriceText(val);
              }}
              leftIcon={<DollarSign size={18} color={colors.inkMuted} />}
            />
          </View>

          <View style={styles.col}>
            <CustomInput
              label="Unidades disponibles"
              placeholder="1"
              keyboardType="number-pad"
              value={stockText}
              onChangeText={(val) => {
                if (formError) setFormError(null);
                setStockText(val.replace(/[^0-9]/g, ''));
              }}
              leftIcon={<Boxes size={18} color={colors.inkMuted} />}
            />
          </View>
        </View>

        <View style={styles.categorySection}>
          <CustomInput
            label="Categoría"
            placeholder="Ej. Hogar, Accesorios, Audio..."
            value={category}
            onChangeText={(val) => {
              if (formError) setFormError(null);
              setCategory(val);
            }}
            leftIcon={<Tag size={18} color={colors.inkMuted} />}
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryChips}
          >
            {PRODUCT_CATEGORIES.map((item) => {
              const selected = category === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setCategory(item);
                  }}
                  style={[
                    styles.chip,
                    selected ? styles.chipActive : undefined,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected ? styles.chipTextActive : undefined,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <CustomInput
          label="URL de fotografía (opcional)"
          placeholder="https://images.unsplash.com/..."
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          value={imageUrl}
          onChangeText={(val) => {
            if (formError) setFormError(null);
            if (previewFailed) setPreviewFailed(false);
            setImageUrl(val);
          }}
          leftIcon={<ImageIcon size={18} color={colors.inkMuted} />}
        />

        <View style={styles.switchCard}>
          <View style={styles.switchCopy}>
            <Text style={styles.switchTitle}>Visible en vitrina</Text>
            <Text style={styles.switchSub}>
              {isActive
                ? 'Los clientes pueden verlo e iniciar consultas en vivo.'
                : 'Oculto temporalmente del catálogo público.'}
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={(next) => {
              triggerSelectionHaptic();
              setIsActive(next);
            }}
            trackColor={{
              false: colors.border,
              true: colors.primary,
            }}
            thumbColor={colors.surfaceElevated}
          />
        </View>

        <View style={styles.footerActions}>
          <CustomButton
            title={isEditing ? 'Guardar cambios' : 'Publicar producto'}
            variant="primary"
            size="lg"
            loading={submitting}
            onPress={() => void handleSave()}
          />

          <CustomButton
            title="Cancelar"
            variant="outline"
            size="md"
            disabled={submitting}
            onPress={onClose}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerTitle: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  closeBtnPressed: {
    opacity: 0.72,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  previewBox: {
    height: 176,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surfaceMuted,
  },
  previewHint: {
    ...typography.caption,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
  },
  errorText: {
    flex: 1,
    ...typography.caption,
    color: colors.danger,
  },
  multilineInput: {
    minHeight: 82,
    paddingTop: spacing.xs,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  col: {
    flex: 1,
    minWidth: 0,
  },
  categorySection: {
    gap: spacing.xs,
  },
  categoryChips: {
    gap: spacing.xs,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.micro,
    fontSize: 12,
    color: colors.inkSecondary,
  },
  chipTextActive: {
    color: colors.inkOnAccent,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  switchTitle: {
    ...typography.bodySemiBold,
    color: colors.inkPrimary,
  },
  switchSub: {
    ...typography.micro,
    color: colors.inkSecondary,
  },
  footerActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
