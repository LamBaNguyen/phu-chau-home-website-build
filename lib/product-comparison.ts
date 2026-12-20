export type ProductComparisonType = {
  id: string
  name: string
}

export type ProductComparisonCategory = {
  id: string
  parent_id: string | null
  name: string
}

export type ProductCategoryLink = {
  product_id: string
  category_id: string
}

export type ProductWithComparisonTypes = {
  types?: ProductComparisonType[]
}

export function resolveProductComparisonTypes(
  categories: ProductComparisonCategory[],
  categoryIds: string[],
): ProductComparisonType[] {
  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  const typesById = new Map<string, ProductComparisonType>()

  for (const categoryId of categoryIds) {
    let current = categoriesById.get(categoryId)
    const visited = new Set<string>()

    while (current?.parent_id && !visited.has(current.id)) {
      visited.add(current.id)
      const parent = categoriesById.get(current.parent_id)
      if (!parent) break

      if (!parent.parent_id) {
        typesById.set(current.id, { id: current.id, name: current.name })
        break
      }

      current = parent
    }
  }

  return [...typesById.values()].sort((left, right) => left.name.localeCompare(right.name, 'vi'))
}

export function mapProductComparisonTypes(
  categories: ProductComparisonCategory[],
  links: ProductCategoryLink[],
): Map<string, ProductComparisonType[]> {
  const categoryIdsByProduct = new Map<string, string[]>()
  for (const link of links) {
    const categoryIds = categoryIdsByProduct.get(link.product_id) ?? []
    categoryIds.push(link.category_id)
    categoryIdsByProduct.set(link.product_id, categoryIds)
  }

  return new Map(
    [...categoryIdsByProduct].map(([productId, categoryIds]) => [
      productId,
      resolveProductComparisonTypes(categories, categoryIds),
    ]),
  )
}

export function getSharedComparisonTypes(
  products: ProductWithComparisonTypes[],
): ProductComparisonType[] {
  if (!products.length) return []

  const firstTypes = new Map((products[0].types ?? []).map((type) => [type.id, type]))
  for (const product of products.slice(1)) {
    const productTypeIds = new Set((product.types ?? []).map((type) => type.id))
    for (const typeId of firstTypes.keys()) {
      if (!productTypeIds.has(typeId)) firstTypes.delete(typeId)
    }
  }

  return [...firstTypes.values()]
}
