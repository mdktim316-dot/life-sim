import type { Life } from '../../engine'
import { MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { money, plural } from '../format'
import { open } from '../store'

export function ShoppingScreen({ life }: { life: Life }) {
  return (
    <Page title="Shopping" aside={`${money(life.money.cash)} cash`}>
      <nav className="menulist">
        <MenuRow icon={icons.car} title="Car lot" note="What is for sale this year" onClick={() => open('dealer')} />
        <MenuRow icon={icons.sell} title="Sell my stuff" note={life.garage.length ? plural(life.garage.length, 'car') : 'Nothing to sell yet'} onClick={() => open('sell')} />
      </nav>
    </Page>
  )
}
